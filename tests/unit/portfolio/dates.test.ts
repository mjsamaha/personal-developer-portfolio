import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  formatDateRange,
  isExpired,
  toIsoDate,
} from "../../../lib/portfolio/dates";

describe("formatCalendarDate", () => {
  it("formats a full date", () => {
    expect(formatCalendarDate("2021-03-12")).toBe("12 Mar 2021");
  });

  it("formats a year-month date", () => {
    expect(formatCalendarDate("2021-03")).toBe("Mar 2021");
  });

  it("does not pad or drop the day", () => {
    expect(formatCalendarDate("2021-12-01")).toBe("1 Dec 2021");
  });

  it("returns an unrecognised value unchanged instead of throwing", () => {
    expect(formatCalendarDate("sometime")).toBe("sometime");
  });
});

describe("formatDateRange", () => {
  it("shows Present when an experience has no end date", () => {
    expect(formatDateRange("2021-03", undefined, { presentWhenOpen: true })).toBe(
      "Mar 2021 – Present",
    );
  });

  it("shows both ends of a closed range", () => {
    expect(formatDateRange("2021-03", "2023-07-15", { presentWhenOpen: true })).toBe(
      "Mar 2021 – 15 Jul 2023",
    );
  });

  it("returns nothing when there are no dates", () => {
    expect(formatDateRange(undefined, undefined)).toBeUndefined();
  });

  it("shows only the end date when there is no start", () => {
    expect(formatDateRange(undefined, "2019-06")).toBe("Jun 2019");
  });

  it("shows only the start date when an optional range is open", () => {
    expect(formatDateRange("2019-09", undefined)).toBe("Sep 2019");
  });
});

describe("isExpired", () => {
  const today = "2024-03-10";

  it("is false when there is no expiry date", () => {
    expect(isExpired(undefined, today)).toBe(false);
  });

  it("is true when the expiry date is strictly before today", () => {
    expect(isExpired("2024-03-09", today)).toBe(true);
  });

  it("is false on the expiry date itself", () => {
    expect(isExpired("2024-03-10", today)).toBe(false);
  });

  it("is false when the expiry date is in the future", () => {
    expect(isExpired("2025-01-01", today)).toBe(false);
  });

  it("treats a year-month expiry as valid through the end of that month", () => {
    expect(isExpired("2024-03", "2024-03-31")).toBe(false);
    expect(isExpired("2024-03", "2024-04-01")).toBe(true);
  });

  it("handles the end of February in a leap year", () => {
    expect(isExpired("2024-02", "2024-02-29")).toBe(false);
    expect(isExpired("2024-02", "2024-03-01")).toBe(true);
  });

  it("is false for a value that is not a calendar date", () => {
    expect(isExpired("soon", today)).toBe(false);
  });
});

describe("toIsoDate", () => {
  it("formats the UTC calendar date", () => {
    expect(toIsoDate(new Date(Date.UTC(2024, 2, 5, 23, 59)))).toBe("2024-03-05");
  });
});
