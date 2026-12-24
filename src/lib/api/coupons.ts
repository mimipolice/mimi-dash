export type Coupon = {
  id: string;
  code: string;
  reward_amount: string;
  usage_limit: string;
  expires_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  actual_used_count: string;
};

export interface CouponUsageDetails {
  id: string;
  user_id: string;
  used_at: string;
  user_name: string;
}

export interface CouponUsageStatistics {
  total_used: string;
  unique_users: string;
  first_used: string;
  last_used: string;
  remaining_uses: string;
}

export interface CouponUsageData {
  coupon: Coupon;
  usage_details: CouponUsageDetails[];
  statistics: CouponUsageStatistics;
}

/** What the backend gave as the reason. Without one the page shows its own words. */
async function reason(response: Response): Promise<Error> {
  const answer = await response.json().catch(() => null);
  return new Error(answer?.errors?.join(", ") || answer?.error?.message || "");
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const response = await fetch("/api/admin/coupons");
  if (!response.ok) {
    throw new Error("Failed to fetch coupons");
  }
  // the route answers 200 even when the backend refused, only the list tells
  const result = await response.json();
  if (!Array.isArray(result.data)) throw new Error("Failed to fetch coupons");
  return result.data;
}

export async function createCoupon(
  data: Omit<
    Coupon,
    "id" | "is_active" | "created_at" | "updated_at" | "actual_used_count"
  >
) {
  const response = await fetch("/api/admin/coupons", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw await reason(response);
  }
  return response.json();
}

export async function updateCoupon(data: Partial<Coupon> & { id: string }) {
  const response = await fetch(`/api/admin/coupons`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw await reason(response);
  }
  return response.json();
}

export async function fetchCouponUsage(id: string): Promise<CouponUsageData> {
  const response = await fetch(`/api/admin/coupons/${id}/usage`);
  if (!response.ok) {
    throw await reason(response);
  }
  const result = await response.json();
  return result.data;
}

export async function deleteCoupon(id: string) {
  const response = await fetch(`/api/admin/coupons/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw await reason(response);
  }
  return response.json();
}
