import electronPath from "electron";
import { runElectronSmoke } from "./run-electron-smoke.js";

runElectronSmoke(electronPath, ["."]);
