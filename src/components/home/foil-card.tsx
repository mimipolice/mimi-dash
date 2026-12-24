"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { CardPicture } from "@/config";
import { calm, mount, program, uniform, type Scene, type View } from "@/lib/gl";
import { FRAGMENT, VERTEX } from "./foil";
import css from "./home.module.css";

const REST = [0.2, -0.5, 0.2];
const SWEEP = 1500;

/**
 * The card on the front page. The picture on it comes from the settings: a cut-out figure stands in front of the
 * foil, a full picture is printed on the card, and without a picture the foil is there alone.
 */
export function FoilCard({ picture }: { picture: CardPicture | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figure = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const quiet = calm();
    const upright = matchMedia("(max-aspect-ratio: 23/20)");
    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    let started = 0;
    let before = 0;
    let art: TexImageSource | null = null;
    let load: ((source: TexImageSource) => void) | null = null;

    const stage = mount(el, (gl): Scene => {
      const p = program(gl, VERTEX, FRAGMENT);
      const corners = gl.createVertexArray();
      gl.bindVertexArray(corners);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(gl.getAttribLocation(p, "a"));
      gl.vertexAttribPointer(gl.getAttribLocation(p, "a"), 2, gl.FLOAT, false, 0, 0);
      const texture = gl.createTexture();
      let ready = false;
      load = (source) => {
        art = source;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ready = true;
      };
      if (art) load(art);

      const rot = [...REST];
      return {
        step(now) {
          started ||= now;
          const dt = Math.min(50, now - (before || now));
          before = now;
          const run = quiet ? 1 : Math.min(1, (now - started) / SWEEP);
          const ease = 1 - (1 - run) ** 4;
          const pull = 1 - Math.exp(-dt / 140);
          const down = quiet ? 0 : Math.min(1, scrollY / innerHeight);
          const want = { x: pointer.x * 0.1 + down * 0.22, y: pointer.y * -0.06 + down * 0.08 };
          tilt.x += (want.x - tilt.x) * pull;
          tilt.y += (want.y - tilt.y) * pull;
          rot[0] = REST[0] + tilt.y;
          rot[1] = REST[1] + tilt.x - (1 - ease) * 0.42;
          const moving = run < 1 || Math.abs(want.x - tilt.x) + Math.abs(want.y - tilt.y) > 0.0006;
          if (!moving) before = 0;
          return moving;
        },
        paint(view: View, shift) {
          const wide = !upright.matches;
          const unit = view.height / (wide ? 900 : 760);
          const off = [view.width / unit - 1440, 0];
          gl.useProgram(p);
          gl.uniform2f(uniform(gl, p, "res"), view.width * view.scale, view.height * view.scale);
          gl.uniform2f(uniform(gl, p, "shift"), ...shift);
          gl.uniform3f(uniform(gl, p, "view"), off[0], off[1], 1 / (unit * view.scale));
          gl.uniform1f(uniform(gl, p, "veil"), wide ? 0 : 190 * view.scale);
          gl.uniform3f(uniform(gl, p, "rot"), rot[0], rot[1], rot[2]);
          gl.uniform1i(uniform(gl, p, "print"), !ready || !picture ? 0 : picture.fit === "full" ? 1 : 2);
          gl.uniform1i(uniform(gl, p, "art"), 1);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          if (figure.current) {
            const at = el.getBoundingClientRect();
            const box = figure.current.getBoundingClientRect();
            gl.uniform4f(
              uniform(gl, p, "artBox"),
              (box.left - at.left) / unit - off[0],
              (box.top - at.top) / unit - off[1],
              box.width / unit,
              box.height / unit
            );
          }
          gl.bindVertexArray(corners);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.bindVertexArray(null);
        },
      };
    });
    if (!stage) return;

    let gone = false;
    const show = (source: TexImageSource) => {
      if (gone) return;
      load?.(source);
      stage.wake();
    };
    if (picture?.fit === "full") {
      const print = new window.Image();
      print.src = picture.src;
      print.decode().then(() => show(print), () => {});
    } else if (figure.current) {
      // only the outline is needed for the shadow, a small copy is enough
      const img = figure.current;
      img.decode().then(() => {
        const small = document.createElement("canvas");
        small.width = 256;
        small.height = Math.round((256 * img.naturalHeight) / img.naturalWidth);
        small.getContext("2d")!.drawImage(img, 0, 0, small.width, small.height);
        show(small);
      }, () => {});
    }

    if (quiet) return () => { gone = true; stage.stop(); };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = (e.clientY / innerHeight) * 2 - 1;
      stage.wake();
    };
    const scroll = () => scrollY < innerHeight * 1.1 && stage.wake();
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      gone = true;
      removeEventListener("pointermove", move);
      removeEventListener("scroll", scroll);
      stage.stop();
    };
  }, [picture]);

  return (
    <div className={css.card}>
      <canvas ref={canvas} aria-hidden={picture?.fit !== "full"} role={picture?.fit === "full" ? "img" : undefined} aria-label={picture?.fit === "full" ? picture.alt : undefined} />
      {picture?.fit === "figure" && (
        <Image
          ref={figure}
          className={css.figure}
          src={picture.src}
          width={picture.width}
          height={picture.height}
          alt={picture.alt}
          sizes="(max-aspect-ratio: 23/20) 118vw, 96vh"
          priority
        />
      )}
    </div>
  );
}
