import process from "process";
import { Buffer } from "buffer";

const globalObj = globalThis as typeof globalThis & {
  process?: typeof process;
  Buffer?: typeof Buffer;
};

if (!globalObj.process) globalObj.process = process;
if (!globalObj.process.env) globalObj.process.env = {};
if (!globalObj.process.version) globalObj.process.version = "v0.0.0";
if (!globalObj.Buffer) globalObj.Buffer = Buffer;
