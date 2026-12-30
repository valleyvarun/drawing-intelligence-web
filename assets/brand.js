"use strict";

// Single source of truth for the site’s brand purple.
// Canvas artwork uses this constant directly and CSS uses --accent.
const DRAWING_INTELLIGENCE_PURPLE = "#BC2EB2";
document.documentElement.style.setProperty("--accent", DRAWING_INTELLIGENCE_PURPLE);
