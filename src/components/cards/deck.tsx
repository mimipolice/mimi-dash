"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CARD_FIELDS, layDeck, type Deck, type RarityCount } from "@/lib/deck";
import { lookThrough, project, type Vec3 } from "@/lib/camera";
import { calm, mount, program, uniform, type Scene } from "@/lib/gl";
import { formatNumber } from "@/lib/format";
import { FRAGMENT, VERTEX } from "./deck-shader";
import css from "./cards.module.css";

const BOX = (() => {
  const out: number[] = [];
  const face = (n: Vec3, v: Vec3[]) => {
    for (const k of [0, 1, 2, 0, 2, 3]) out.push(...v[k], ...n);
  };
  face([-1, 0, 0], [[0, 0, -0.5], [0, 1, -0.5], [0, 1, 0.5], [0, 0, 0.5]]);
  face([1, 0, 0], [[1, 0, -0.5], [1, 1, -0.5], [1, 1, 0.5], [1, 0, 0.5]]);
  face([0, 1, 0], [[0, 1, -0.5], [1, 1, -0.5], [1, 1, 0.5], [0, 1, 0.5]]);
  face([0, 0, 1], [[0, 0, 0.5], [1, 0, 0.5], [1, 1, 0.5], [0, 1, 0.5]]);
  return new Float32Array(out);
})();

const camera = (width: number, height: number) =>
  width / height > 1.15
    ? lookThrough([-104, 316, 286], [174, 131, 32], 32.5, width / height)
    : lookThrough([-160, 355, 215], [72, 112, 30], 36, width / height);

const RISE = 1100;
const SINK = 260;

/** `words` is the text that stands over the deck: no name of a group may run into it. */
export function CardDeck({
  rows,
  label,
  words,
}: {
  rows: RarityCount[];
  label: string;
  words: React.RefObject<HTMLElement | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const deck = useMemo(() => layDeck(rows), [rows]);
  const next = useRef(deck);
  const wake = useRef<(() => void) | null>(null);
  const [box, setBox] = useState<{ width: number; height: number; right: number; bottom: number } | null>(null);

  useEffect(() => {
    const el = canvas.current!;
    const quiet = calm();
    let shown: Deck | null = null;
    let since = 0;
    let sinking = 0;
    const pointer = { want: 0, at: 0 };
    let before = 0;
    const stage = mount(el, (gl): Scene => {
      const p = program(gl, VERTEX, FRAGMENT);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const attribute = (name: string, size: number, stride: number, offset: number, each: number) => {
        const at = gl.getAttribLocation(p, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
        gl.vertexAttribDivisor(at, each);
      };
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, BOX, gl.STATIC_DRAW);
      attribute("p", 3, 6, 0, 0);
      attribute("nr", 3, 6, 3, 0);
      const cards = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cards);
      attribute("card", 4, CARD_FIELDS, 0, 1);
      attribute("chance", 1, CARD_FIELDS, 4, 1);
      gl.bindVertexArray(null);
      const load = (d: Deck) => {
        shown = d;
        gl.bindBuffer(gl.ARRAY_BUFFER, cards);
        gl.bufferData(gl.ARRAY_BUFFER, d.cards, gl.DYNAMIC_DRAW);
      };
      shown = null;
      let rise = 1;
      return {
        step(now) {
          if (!shown || shown !== next.current) {
            if (!shown || quiet) {
              load(next.current);
              since = now;
              sinking = 0;
            } else {
              // another pool: the old cards go down before the new ones come up
              sinking ||= now;
              if (now - sinking > SINK) {
                load(next.current);
                since = now;
                sinking = 0;
              }
            }
          }
          rise = quiet ? 1 : sinking ? Math.max(0, 1 - (now - sinking) / SINK) : Math.min(1, (now - since) / RISE);
          const pull = 1 - Math.exp(-Math.min(50, now - (before || now)) / 160);
          before = now;
          pointer.at += (pointer.want - pointer.at) * pull;
          const moving = rise < 1 || !!sinking || Math.abs(pointer.want - pointer.at) > 0.002;
          if (!moving) before = 0;
          return moving;
        },
        paint(view, shift) {
          gl.clearColor(0, 0, 0, 1);
          gl.enable(gl.DEPTH_TEST);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          if (!shown?.cards.length) return;
          gl.useProgram(p);
          gl.uniformMatrix4fv(uniform(gl, p, "M"), false, camera(view.width, view.height));
          gl.uniform3f(uniform(gl, p, "E"), -60, 290, 330);
          gl.uniform1f(uniform(gl, p, "rise"), rise);
          gl.uniform1f(uniform(gl, p, "turn"), pointer.at);
          gl.uniform2f(
            uniform(gl, p, "shift"),
            (2 * shift[0]) / (view.width * view.scale),
            (2 * shift[1]) / (view.height * view.scale)
          );
          gl.bindVertexArray(vao);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, BOX.length / 6, shown.cards.length / CARD_FIELDS);
          gl.bindVertexArray(null);
        },
      };
    });
    if (!stage) return;
    wake.current = stage.wake;
    const text = words.current;
    const sized = new ResizeObserver(() => {
      const from = el.getBoundingClientRect();
      const over = text?.getBoundingClientRect();
      setBox({
        width: el.clientWidth,
        height: el.clientHeight,
        right: over ? over.right - from.left + 10 : 0,
        bottom: over ? over.bottom - from.top + 6 : 0,
      });
    });
    sized.observe(el);
    if (text) sized.observe(text);
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.want = (e.clientX / innerWidth) * 2 - 1;
      stage.wake();
    };
    if (!quiet) addEventListener("pointermove", move, { passive: true });
    return () => {
      removeEventListener("pointermove", move);
      sized.disconnect();
      stage.stop();
      wake.current = null;
    };
  }, [words]);

  useEffect(() => {
    next.current = deck;
    wake.current?.();
  }, [deck]);

  const names = useMemo(() => {
    if (!box?.width) return [];
    const m = camera(box.width, box.height);
    const free: { left: number; right: number; top: number }[] = [];
    return deck.groups.flatMap((g) => {
      const at = project(m, [(g.from + g.to) / 2, 88 + g.lift * 1.12 + 5, -31]);
      if (!at) return [];
      const text = `${g.rarity} ${formatNumber(g.count)}`;
      const half = text.length * 5.6 + 6;
      const x = at.x * box.width;
      const y = at.y * box.height;
      if (x - half < 12 || x + half > box.width - 12 || y < 30) return [];
      if (x - half < box.right && y - 24 < box.bottom) return [];
      if (free.some((f) => x - half < f.right && x + half > f.left && Math.abs(f.top - y) < 26)) return [];
      free.push({ left: x - half, right: x + half, top: y });
      // a new deck brings its names with it, a new window size only moves them
      return [{ key: `${g.rarity} ${deck.cards.length}`, text, x, y }];
    });
  }, [box, deck]);

  return (
    <div className={css.deck} role="img" aria-label={label}>
      <canvas ref={canvas} />
      {names.map((n) => (
        <span key={n.key} className={css.tag} style={{ left: n.x, top: n.y }}>
          {n.text}
        </span>
      ))}
    </div>
  );
}
