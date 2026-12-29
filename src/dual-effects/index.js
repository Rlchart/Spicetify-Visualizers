// Registry of dual-screen animation styles.
import { dualRicochet } from "./ricochet.js";
import { dualHorizon } from "./horizon.js";
import { dualDialogue } from "./dialogue.js";
import { dualVortex } from "./vortex.js";
import { dualStudio } from "./studio.js";

export const DUAL_STYLES = [
  { id: "dual-ricochet", name: "2× Ricochet", dual: true, make: dualRicochet },
  { id: "dual-horizon", name: "2× Horizon", dual: true, make: dualHorizon },
  { id: "dual-dialogue", name: "2× Dialogue", dual: true, make: dualDialogue },
  { id: "dual-vortex", name: "2× Vortex", dual: true, make: dualVortex },
  { id: "dual-studio", name: "2× Studio", dual: true, make: dualStudio },
];
