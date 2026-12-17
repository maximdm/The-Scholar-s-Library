import { describe, expect, it } from "vitest";
import { judgeLine, lineSimilarity } from "@/lib/poetry/practice";

const line = "It is the green-eyed monster which doth mock";

describe("next-verse matching", () => {
  it("ignores case, punctuation and diacritics", () => {
    expect(lineSimilarity("IT IS THE GREEN EYED MONSTER WHICH DOTH MOCK!", line)).toBe(1);
    expect(judgeLine("it is the green eyed monster which doth mock", line)).toBe("correct");
  });

  it("calls a one-word slip close", () => {
    expect(judgeLine("It is the green-eyed monster which does mock", line)).toBe("close");
  });

  it("calls an unrelated line wrong", () => {
    expect(judgeLine("To be or not to be", line)).toBe("wrong");
  });

  it("treats empty input as wrong", () => {
    expect(judgeLine("", line)).toBe("wrong");
  });

  it("scores between 0 and 1", () => {
    const score = lineSimilarity("half a line", line);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThan(1);
  });
});
