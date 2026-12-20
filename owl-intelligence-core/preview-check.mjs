// Executed explicitly by an operator in a Vercel Preview build, not by normal CI.
import {probeCloud} from "./live-cloud.mjs";
const report=await probeCloud({live:process.argv.includes("--live")});
console.log("OWL_006H_REPORT "+JSON.stringify(report));
// Strict gate for explicit runs; exit 2 means real proof is incomplete.
if(report.status!=="passed")process.exitCode=2;
