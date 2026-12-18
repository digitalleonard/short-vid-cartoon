export interface Finding { check: string; level: "fail" | "warn"; scene?: string; t?: number; who?: string; msg: string; hint: string; shot?: number }
export interface CheckReport { results: { id: string; title: string; status: "pass" | "warn" | "fail"; measured: string; findings: Finding[] }[]; failed: number; warned: number }
