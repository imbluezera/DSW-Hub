import { describe, expect, it } from "vitest";
import { OpenFFBoardQueue } from "../src/main/hardware/openffboard";
import {
  decodeWheelReport,
  readCommand,
  wheelProfileSchema,
  wheelValuesSchema,
  writeCommand,
} from "../src/shared/wheel";

describe("Wheel Standard public protocol — simulated transport", () => {
  it("serializes commands and accepts fragmented, matched frames only", async () => {
    const sent: string[] = [];
    const q = new OpenFFBoardQueue(async (c) => {
      sent.push(c);
    });
    const first = q.query("axis.degrees?");
    const second = q.query("dswinput.map?0");
    await Promise.resolve();
    expect(sent).toEqual(["axis.degrees?"]);
    q.feed("[axis.invert?|1]\n[axis.degr");
    q.feed("ees?|900]\n");
    expect(await first).toBe("900");
    await new Promise((r) => setTimeout(r, 0));
    expect(sent).toEqual(["axis.degrees?", "dswinput.map?0"]);
    q.feed("[dswinput.map?0|6]\n");
    expect(await second).toBe("6");
  });
  it("fails closed on timeout and never sends queued writes afterward", async () => {
    const sent: string[] = [];
    const q = new OpenFFBoardQueue(async (c) => {
      sent.push(c);
    }, 15);
    const first = expect(q.query("axis.degrees?")).rejects.toThrow("Timeout");
    const second = expect(q.query("axis.degrees=900")).rejects.toThrow("Reconecte");
    await Promise.all([first, second]);
    q.feed("[axis.degrees?|900]\n");
    expect(sent).toEqual(["axis.degrees?"]);
  });
  it("reports explicit errors without success or retries", async () => {
    const q = new OpenFFBoardQueue(async () => {});
    const result = expect(q.query("axis.invert=1")).rejects.toThrow("recusou");
    await Promise.resolve();
    q.feed("[axis.invert=1|ERR]\n");
    await result;
  });
  it("validates settings and profiles, excluding motor, persistence and autocal", () => {
    expect(writeCommand("apin.min?5", -100)).toBe("apin.min=-100?5");
    expect(readCommand("dswinput.map?6")).toBe("dswinput.map?6");
    expect(readCommand("axis.degrees")).toBe("axis.degrees?");
    for (const values of [
      { "axis.degrees": 89 },
      { "axis.invert": 2 },
      { "dswinput.map?7": 0 },
      { "dswinput.map?0": 10 },
      { "apin.min?6": 0 },
      { "sys.save": 1 },
      { "apin.autocal": 1 },
      { "ffbdiag.mode": 1 },
      { "axis.zeroenc": 1 },
      {},
    ])
      expect(wheelValuesSchema.safeParse(values).success).toBe(false);
    const profile = {
      schemaVersion: 1,
      firmware: "0.4.0-exp2",
      name: "Local",
      values: { "axis.degrees": 900 },
    };
    expect(wheelProfileSchema.safeParse(profile).success).toBe(true);
    expect(wheelProfileSchema.safeParse({ ...profile, script: "bad" }).success).toBe(false);
    expect(wheelProfileSchema.safeParse({ ...profile, firmware: "other" }).success).toBe(false);
  });
  it("decodes eight signed axes and all 64 buttons; ignores PID and malformed reports", () => {
    const data = Buffer.alloc(25);
    data[0] = 1;
    data[1] = 1;
    data[8] = 128;
    data.writeInt16LE(-32767, 9);
    data.writeInt16LE(32767, 23);
    const result = decodeWheelReport(data);
    expect(result?.axes).toEqual([-32767, 0, 0, 0, 0, 0, 0, 32767]);
    expect(result?.buttons).toHaveLength(64);
    expect(result?.buttons[0]).toBe(true);
    expect(result?.buttons[63]).toBe(true);
    expect(result?.buttons.filter(Boolean)).toHaveLength(2);
    expect(decodeWheelReport(Buffer.from([2, 0]))).toBeNull();
    expect(decodeWheelReport(data.subarray(0, 24))).toBeNull();
  });
});
