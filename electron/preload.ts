import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("planMan", {
  platform: process.platform
});
