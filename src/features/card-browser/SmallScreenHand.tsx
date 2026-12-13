/*
 * D-081: the hand of the day at the switch width and below (D-083: 860 px unless changed), where the desktop fan
 * (D-073) leaves only the first cards visible. Two layouts, chosen on the
 * preferences page (HandLayoutProvider):
 * - carousel (default): the cards scroll sideways and snap to the middle; the
 *   middle card sits on top and its neighbours peek out, smaller and tilted;
 *   dots and "4 / 7 · name" show where you are.
 * - spotlight: one large card, with the whole hand below as a small fan that
 *   works as an index (tap, or slide a finger along it), plus swipe and
 *   previous/next buttons on the large card.
 * In both, the card on top shows its action icons; tapping it opens the
 * details overlay, tapping another card brings that one on top first.
 */
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import type { HandLayout } from "../preferences/preferenceStorage.ts";
import type { CardBrowserCard } from "./types.ts";
import "./SmallScreenHand.css";

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

export type RenderHandCard = (
  card: CardBrowserCard,
  options: { onSelect: (card: CardBrowserCard) => void; showActions: boolean },
) => ReactNode;

type HandProps = {
  cards: CardBrowserCard[];
  label: string;
  /** Renders one card (a CardTile) with the page's actions. */
  renderCard: RenderHandCard;
  /** Opens the details overlay. */
  onOpen: (card: CardBrowserCard) => void;
};

type SmallScreenHandProps = HandProps & { layout: HandLayout };

export default function SmallScreenHand({ layout, ...hand }: SmallScreenHandProps) {
  return layout === "spotlight" ? <SpotlightHand {...hand} /> : <CarouselHand {...hand} />;
}

/**
 * Renders one card through the page's renderCard as a component, so the
 * handlers built here only run on events (React's rules for refs).
 */
function HandCard({
  render,
  card,
  showActions,
  onSelect,
}: {
  render: RenderHandCard;
  card: CardBrowserCard;
  showActions: boolean;
  onSelect: (card: CardBrowserCard) => void;
}) {
  return render(card, { onSelect, showActions });
}

function CarouselHand({ cards, label, renderCard, onOpen }: HandProps) {
  const { t } = useTranslation("cards");
  const middle = Math.floor((cards.length - 1) / 2);
  const [active, setActive] = useState(middle);
  const listRef = useRef<HTMLOListElement>(null);

  function scrollToCard(index: number, behavior: ScrollBehavior = scrollBehavior()) {
    const list = listRef.current;
    const item = list?.children[index];
    if (!list || !(item instanceof HTMLElement)) return;
    list.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - list.clientWidth / 2, behavior });
  }

  // Each scroll frame gives every card its distance from the middle (--d,
  // signed, and --ad, absolute, in cards), which the CSS turns into size,
  // tilt and drop; the nearest card goes on top and becomes the active one.
  // Styles are set directly, so scrolling does not re-render the cards.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;

    function update() {
      frame = 0;
      if (!list) return;
      const middleX = list.scrollLeft + list.clientWidth / 2;
      let nearest = 0;
      let nearestDistance = Infinity;
      Array.from(list.children).forEach((child, index) => {
        if (!(child instanceof HTMLElement)) return;
        // Visible width per card: 62%, matching the -38% margin in the CSS.
        const step = child.offsetWidth * 0.62;
        const distance = (child.offsetLeft + child.offsetWidth / 2 - middleX) / step;
        const clamped = Math.max(-3, Math.min(3, distance));
        child.style.setProperty("--d", clamped.toFixed(3));
        child.style.setProperty("--ad", Math.abs(clamped).toFixed(3));
        child.style.zIndex = String(10 - Math.round(Math.abs(distance)));
        if (Math.abs(distance) < nearestDistance) {
          nearestDistance = Math.abs(distance);
          nearest = index;
        }
      });
      setActive(nearest);
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    scrollToCard(middle, "instant");
    update();
    list.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      list.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [cards, middle]);

  return (
    <div className="small-hand">
      <ol ref={listRef} className="small-hand__carousel" aria-label={label}>
        {cards.map((card, index) => (
          <li key={card.id} className="small-hand__carousel-card">
            <HandCard
              render={renderCard}
              card={card}
              showActions={index === active}
              onSelect={() => (index === active ? onOpen(card) : scrollToCard(index))}
            />
          </li>
        ))}
      </ol>
      <div className="small-hand__pager">
        <p className="small-hand__caption">
          <span className="small-hand__count">
            {t("hand.position", { position: active + 1, count: cards.length })}
          </span>{" "}
          {cards[active]?.name}
        </p>
        <div className="small-hand__dots">
          {cards.map((card, index) => (
            <button
              key={card.id}
              type="button"
              className="small-hand__dot"
              aria-label={t("hand.showCard", { name: card.name })}
              aria-current={index === active}
              onClick={() => scrollToCard(index)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Finger "scrubbing" along the mini fan: with the pointer down, moving
 * sideways picks the card under the finger by its horizontal position.
 * `touch-action: pan-y` in the CSS keeps vertical page scrolling.
 */
function useScrub(count: number, onPick: (index: number) => void) {
  const start = useRef<number | null>(null);
  const scrubbing = useRef(false);

  function pick(event: ReactPointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    onPick(Math.min(count - 1, Math.max(0, Math.floor(ratio * count))));
  }

  function stop() {
    start.current = null;
  }

  return {
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      if (isFromPortal(event)) return;
      start.current = event.clientX;
      scrubbing.current = false;
    },
    onPointerMove(event: ReactPointerEvent<HTMLElement>) {
      if (start.current === null) return;
      if (!scrubbing.current && Math.abs(event.clientX - start.current) < 10) return;
      scrubbing.current = true;
      pick(event);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
  };
}

/**
 * True for a press in a card popover (CardPopover): it is portaled out of
 * the hand, but React still bubbles its events through the hand.
 */
function isFromPortal(event: ReactPointerEvent<HTMLElement>) {
  return !(event.target instanceof Node && event.currentTarget.contains(event.target));
}

function thumbnailOf(card: CardBrowserCard) {
  return card.image_uris?.normal ?? card.card_faces?.[0]?.image_uris?.normal;
}

function SpotlightHand({ cards, label, renderCard, onOpen }: HandProps) {
  const { t } = useTranslation("cards");
  const [active, setActive] = useState(Math.floor((cards.length - 1) / 2));
  const scrub = useScrub(cards.length, setActive);
  const swipeStart = useRef<number | null>(null);
  const swiped = useRef(false);
  // The day's cards can change under a kept index (a new day, a new hand).
  const card = cards[Math.min(active, cards.length - 1)];

  function move(step: number) {
    setActive((index) => Math.min(cards.length - 1, Math.max(0, index + step)));
  }

  return (
    <div className="small-hand">
      <div
        className="small-hand__stage"
        onPointerDown={(event) => {
          if (isFromPortal(event)) return;
          swipeStart.current = event.clientX;
          swiped.current = false;
        }}
        onPointerUp={(event) => {
          if (swipeStart.current === null) return;
          const distance = event.clientX - swipeStart.current;
          swipeStart.current = null;
          if (Math.abs(distance) > 40) {
            swiped.current = true;
            move(distance < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
      >
        <button
          type="button"
          className="small-hand__arrow"
          aria-label={t("hand.previousCard")}
          disabled={active === 0}
          onClick={() => move(-1)}
        >
          ‹
        </button>
        <div key={card.id} className="small-hand__spot">
          <HandCard
            render={renderCard}
            card={card}
            showActions
            onSelect={() => {
              // The click that ends a swipe does not open the card.
              if (!swiped.current) onOpen(card);
            }}
          />
        </div>
        <button
          type="button"
          className="small-hand__arrow"
          aria-label={t("hand.nextCard")}
          disabled={active === cards.length - 1}
          onClick={() => move(1)}
        >
          ›
        </button>
      </div>
      <ol
        className="small-hand__mini"
        aria-label={label}
        style={{ "--hand-count": cards.length } as CSSProperties}
        {...scrub}
      >
        {cards.map((item, index) => (
          <li
            key={item.id}
            className={`small-hand__mini-card${index === active ? " small-hand__mini-card--active" : ""}`}
            // Distance from the middle card, as in the desktop fan.
            style={{ "--hand-offset": index - (cards.length - 1) / 2 } as CSSProperties}
          >
            <button
              type="button"
              className="small-hand__mini-button"
              aria-label={t("hand.showCard", { name: item.name })}
              aria-current={index === active}
              onClick={() => setActive(index)}
            >
              <img className="small-hand__mini-image" src={thumbnailOf(item)} alt="" draggable={false} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
