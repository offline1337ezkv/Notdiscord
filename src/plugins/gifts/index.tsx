/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 NotDiscord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { ChatBarButton, ChatBarButtonFactory } from "@api/ChatButtons";
import { Flex } from "@components/Flex";
import { Devs } from "@utils/constants";
import { sendMessage } from "@utils/discord";
import definePlugin, { IconComponent } from "@utils/types";
import { Channel, Message, RenderModalProps } from "@vencord/discord-types";
import { ContextMenuApi, FluxDispatcher, Menu, Modal, openModal, TextInput, useState } from "@webpack/common";

import pepeBlack from "./img/pepe-black.png";
import pepeGold from "./img/pepe-gold.png";
import pepeGray from "./img/pepe-gray.png";
import pepeGreen from "./img/pepe-green.png";
import pepePurple from "./img/pepe-purple.png";

interface Gift {
    id: string;
    /** word used inside the message content, used to recognise the gift again */
    keyword: string;
    name: string;
    emoji: string;
    price: number;
    image?: string;
    /** card gradient colors [center, edge] like Telegram gift backdrops */
    colors: [string, string];
}

export const GIFTS: Gift[] = [
    { id: "heart", keyword: "сердечко", name: "Сердечко", emoji: "❤️", price: 15, colors: ["#ff7a8a", "#d71921"] },
    { id: "bear", keyword: "мишка", name: "Мишка", emoji: "🧸", price: 15, colors: ["#d2a679", "#8a5a3b"] },
    { id: "roses", keyword: "букет роз", name: "Букет роз", emoji: "🌹", price: 25, colors: ["#e34b5c", "#8e1f33"] },
    { id: "pepe-gray", keyword: "pepe серый", name: "Pepe серый", emoji: "⚪", price: 30, image: pepeGray, colors: ["#8c8c85", "#6c6c66"] },
    { id: "pepe-green", keyword: "pepe зеленый", name: "Pepe зеленый", emoji: "🟢", price: 30, image: pepeGreen, colors: ["#78c585", "#42a171"] },
    { id: "pepe-black", keyword: "pepe черный", name: "Pepe черный", emoji: "⚫", price: 40, image: pepeBlack, colors: ["#363738", "#0e0f0f"] },
    { id: "pepe-purple", keyword: "pepe фиолетовый", name: "Pepe фиолетовый", emoji: "🟣", price: 40, image: pepePurple, colors: ["#ae6cae", "#844784"] },
    { id: "pepe-gold", keyword: "pepe золотой", name: "Pepe золотой", emoji: "🟡", price: 75, image: pepeGold, colors: ["#ccab41", "#987b32"] },
];

const PREFIX = "🎁";

function parseGift(content: string | null | undefined): Gift | null {
    if (!content?.startsWith(PREFIX)) return null;

    const lower = content.toLowerCase();
    return GIFTS.find(g => lower.includes(g.keyword)) ?? null;
}

function giveGift(channel: Channel, gift: Gift, text: string) {
    const content = `${PREFIX} ${gift.keyword} за ${gift.price} коинов`;

    sendMessage(channel.id, {
        content: text ? `${content}\n${text}` : content
    });
}

/** Fullscreen gift opening animation, like in Telegram */
function playGiftAnimation(gift: Gift) {
    if (document.querySelector(".vc-gifts-open")) return;

    const overlay = document.createElement("div");
    overlay.className = "vc-gifts-open";

    const card = document.createElement("div");
    card.className = "vc-gifts-open-card";

    const media = document.createElement("div");
    media.className = "vc-gifts-open-media";

    const box = document.createElement("div");
    box.className = "vc-gifts-open-box";
    box.textContent = "🎁";
    media.appendChild(box);

    if (gift.image) {
        const img = document.createElement("img");
        img.className = "vc-gifts-open-img";
        img.src = gift.image;
        img.alt = gift.name;
        media.appendChild(img);
    } else {
        const emoji = document.createElement("span");
        emoji.className = "vc-gifts-open-emoji";
        emoji.textContent = gift.emoji;
        media.appendChild(emoji);
    }

    const info = document.createElement("div");
    info.className = "vc-gifts-open-info";
    const label = document.createElement("span");
    label.className = "vc-gifts-open-label";
    label.textContent = "Подарок";
    const name = document.createElement("span");
    name.className = "vc-gifts-open-name";
    name.textContent = gift.name;
    const price = document.createElement("span");
    price.className = "vc-gifts-open-price";
    price.textContent = `${gift.price} коинов`;
    info.append(label, name, price);

    card.append(media, info);

    const burst = document.createElement("div");
    burst.className = "vc-gifts-open-burst";
    for (let i = 0; i < 18; i++) {
        const particle = document.createElement("i");
        particle.style.setProperty("--a", `${i * 20}deg`);
        particle.style.animationDelay = `${(i % 3) * 0.04}s`;
        burst.appendChild(particle);
    }

    overlay.append(card, burst);
    document.body.appendChild(overlay);

    const close = () => {
        overlay.classList.remove("vc-gifts-open-shown");
        setTimeout(() => overlay.remove(), 400);
        overlay.removeEventListener("click", close);
    };

    requestAnimationFrame(() => overlay.classList.add("vc-gifts-open-shown"));
    overlay.addEventListener("click", close);
    setTimeout(close, 3200);
}

function GiftModal({ channel, gift, modalProps }: {
    channel: Channel;
    gift: Gift;
    modalProps: RenderModalProps;
}) {
    const [text, setText] = useState("");

    return (
        <Modal
            {...modalProps}
            title={`Подарок: ${gift.name}`}
            subtitle={`${gift.price} коинов`}
            actions={[
                {
                    text: "Отмена",
                    variant: "secondary",
                    onClick: modalProps.onClose
                },
                {
                    text: "Отправить",
                    variant: "primary",
                    onClick: () => {
                        giveGift(channel, gift, text.trim());
                        modalProps.onClose();
                        playGiftAnimation(gift);
                    }
                }
            ]}
        >
            <Flex alignItems="center" gap={12}>
                <GiftPreview gift={gift} size="modal" />
                <TextInput
                    value={text}
                    onChange={setText}
                    placeholder="Текст сообщения (необязательно)"
                    autoFocus
                />
            </Flex>
        </Modal>
    );
}

function GiftMenu({ channel }: { channel: Channel; }) {
    const renderGift = (gift: Gift) => (
        <Menu.MenuItem
            key={gift.id}
            id={"vc-gift-" + gift.id}
            label={`${gift.emoji}  ${gift.name} — ${gift.price} коинов`}
            action={() =>
                openModal(modalProps => (
                    <GiftModal channel={channel} gift={gift} modalProps={modalProps} />
                ))
            }
        />
    );

    return (
        <Menu.Menu
            navId="vc-gift-picker"
            onClose={() => FluxDispatcher.dispatch({ type: "CONTEXT_MENU_CLOSE" })}
            aria-label="Gift Picker"
        >
            <Menu.MenuGroup label="Подарки">
                {GIFTS.slice(0, 3).map(renderGift)}
            </Menu.MenuGroup>

            <Menu.MenuSeparator />

            <Menu.MenuGroup label="Plush Pepe">
                {GIFTS.slice(3).map(renderGift)}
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

function GiftPreview({ gift, size }: { gift: Gift; size: "card" | "modal"; }) {
    if (gift.image)
        return <img className={size === "card" ? "vc-gifts-img" : "vc-gifts-preview-img"} src={gift.image} alt={gift.name} />;

    return <div className={size === "card" ? "vc-gifts-emoji" : "vc-gifts-preview-emoji"}>{gift.emoji}</div>;
}

function GiftCard({ message, gift }: { message: Message; gift: Gift; }) {
    const author = message?.author;
    const nick = author?.globalName || author?.username || "";
    const [from, to] = gift.colors;

    return (
        <div
            className="vc-gifts-card"
            style={{ background: `linear-gradient(160deg, ${from}, ${to})` }}
        >
            <GiftPreview gift={gift} size="card" />
            <div className="vc-gifts-info">
                <span className="vc-gifts-label">вам отправил подарок</span>
                <span className="vc-gifts-name">{nick}</span>
                <span className="vc-gifts-price">{gift.name} за {gift.price} коинов</span>
            </div>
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

        return <GiftCard message={props.message} gift={gift} />;
    }
});
