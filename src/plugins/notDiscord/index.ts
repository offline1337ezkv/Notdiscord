/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 NotDiscord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./fonts.css";

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "NotDiscord",
    description: "Nothing OS inspired monochrome theme with Nothing Red accents and dot-matrix type",
    authors: [Devs.NotDiscord],
    tags: ["Appearance", "Customisation"],
    enabledByDefault: true,
    managedStyle
});
