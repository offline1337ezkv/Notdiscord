/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 NotDiscord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { ChatBarButton, ChatBarButtonFactory } from "@api/ChatButtons";
import { Devs } from "@utils/constants";
import { sendMessage } from "@utils/discord";
import definePlugin, { IconComponent } from "@utils/types";
import { Channel } from "@vencord/discord-types";
import { ContextMenuApi, FluxDispatcher, Menu } from "@webpack/common";

interface Gift {
    id: string;
    /** word used inside the message content, used to recognise the gift again */
    keyword: string;
    name: string;
    emoji: string;
    price: number;
}

export const GIFTS: Gift[] = [
    { id: "heart", keyword: "сердечко", name: "Сердечко", emoji: "❤️", price: 15 },
    { id: "bear", keyword: "мишка", name: "Мишка", emoji: "🧸", price: 15 },
    { id: "roses", keyword: "букет роз", name: "Букет роз", emoji: "🌹", price: 25 },
];

const PREFIX = "🎁";

function parseGift(content: string | null | undefined): Gift | null {
    if (!content?.startsWith(PREFIX)) return null;

    const lower = content.toLowerCase();
    return GIFTS.find(g => lower.includes(g.keyword)) ?? null;
}

function giveGift(channel: Channel, gift: Gift) {
    sendMessage(channel.id, {
        content: `${PREFIX} ${gift.keyword} (${gift.price} коинов)`
    });
}

function GiftMenu({ channel }: { channel: Channel; }) {
    return (
        <Menu.Menu
            navId="vc-gift-picker"
            onClose={() => FluxDispatcher.dispatch({ type: "CONTEXT_MENU_CLOSE" })}
            aria-label="Gift Picker"
        >
            <Menu.MenuGroup label="Подарки">
                {GIFTS.map(gift => (
                    <Menu.MenuItem
                        key={gift.id}
                        id={"vc-gift-" + gift.id}
                        label={`${gift.emoji}  ${gift.name} — ${gift.price} коинов`}
                        action={() => giveGift(channel, gift)}
                    />
                ))}
            </Menu.MenuGroup>
        </Menu.Menu>
    );
}

const GiftIcon: IconComponent = ({ height = 24, width = 24, className }) => (
    <svg
        width={width}
        height={height}
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M20 12v10H4V12" />
        <path d="M2 7h20v5H2z" />
        <path d="M12 22V7" />
        <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
        <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
    </svg>
);

const GiftButton: ChatBarButtonFactory = ({ channel, isAnyChat }) => {
    if (!isAnyChat) return null;

    return (
        <ChatBarButton
            tooltip="Подарить"
            onClick={event =>
                ContextMenuApi.openContextMenu(event, () => <GiftMenu channel={channel} />)
            }
        >
            <GiftIcon />
        </ChatBarButton>
    );
};

function GiftCard({ gift }: { gift: Gift; }) {
    return (
        <div className="vc-gifts-card">
            <div className="vc-gifts-emoji">{gift.emoji}</div>
            <div className="vc-gifts-info">
                <span className="vc-gifts-label">Подарок</span>
                <span className="vc-gifts-name">{gift.name}</span>
                <span className="vc-gifts-price">{gift.price} коинов</span>
            </div>
            <span className="vc-gifts-wrap" aria-hidden="true" />
        </div>
    );
}

export default definePlugin({
    name: "Gifts",
    description: "Gift button in the chat bar: send hearts, teddy bears and roses for coins",
    authors: [Devs.NotDiscord],
    tags: ["Chat", "Fun"],
    enabledByDefault: true,

    chatBarButton: {
        icon: GiftIcon,
        render: GiftButton
    },

    renderMessageAccessory(props) {
        const gift = parseGift(props.message?.content);
        if (!gift) return null;

        return <GiftCard gift={gift} />;
    }
});
