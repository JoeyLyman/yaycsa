import type { PanelState } from '#lib/components/layouts/app-shell/index.ts';

/** How far (px) the sheet must be dragged to switch heights on release; shorter drags spring back. */
const SNAP_DISTANCE = 60;

/** How far (px) a mouse/pen press must move before it's a drag rather than a click. */
const DRAG_THRESHOLD = 6;

/**
 * The narrow bottom sheet's drag gestures (SidePanel uses one of these):
 * - the handle: drag it up or down with a finger, pen or mouse; a tap or click (or Enter)
 *   switches between the two heights;
 * - the list: pull it down while it's scrolled to the very top to drop the sheet to its
 *   peek. Anywhere else in the list, or pulling up, just scrolls it.
 * While dragging, the sheet follows the pointer. On release it switches heights if it
 * moved far enough (SNAP_DISTANCE), otherwise it springs back.
 */
export class SheetDrag {
	/**
	 * How far the sheet is being dragged right now, in px from where it rests (down is
	 * positive). null when no drag is in progress; SidePanel turns the sheet's animation
	 * off while it isn't null, so the sheet follows the finger with no delay.
	 */
	distance = $state<number | null>(null);

	/** The shell's panel state, whose `sheetExpanded` the gestures change. */
	#panel: PanelState;

	/**
	 * The press on the handle in progress: where it started, and whether it has moved far
	 * enough to be a drag rather than a tap. null when the handle isn't pressed.
	 */
	#handlePress: { startY: number; isDrag: boolean } | null = null;

	/**
	 * True for a moment after a drag ends: the browser also fires a click when the pointer
	 * is released, and that click must not toggle the sheet again (or open a list item).
	 */
	#ignoreClick = false;

	constructor(panel: PanelState) {
		this.#panel = panel;
	}

	/** End a drag: switch heights if it went far enough, else spring back. */
	#finish() {
		const distance = this.distance ?? 0;
		this.distance = null;
		if (this.#panel.sheetExpanded && distance > SNAP_DISTANCE) this.#panel.collapseSheet();
		else if (!this.#panel.sheetExpanded && distance < -SNAP_DISTANCE) this.#panel.expandSheet();
	}

	/** Swallow the click the browser fires right after a drag ends. */
	#swallowNextClick() {
		this.#ignoreClick = true;
		setTimeout(() => (this.#ignoreClick = false));
	}

	/** Event handlers for the handle button: spread them onto it (`{...drag.handle}`). */
	readonly handle = {
		onpointerdown: (event: PointerEvent) => {
			if (!event.isPrimary || event.button !== 0) return;
			this.#handlePress = { startY: event.clientY, isDrag: false };
			// Keep getting move/up events even if the pointer leaves the handle.
			(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		},
		onpointermove: (event: PointerEvent) => {
			const press = this.#handlePress;
			if (!press) return;
			const distance = event.clientY - press.startY;
			// Small wobbles during a tap don't count as dragging.
			if (!press.isDrag && Math.abs(distance) < DRAG_THRESHOLD) return;
			press.isDrag = true;
			this.distance = distance;
		},
		onpointerup: () => {
			const press = this.#handlePress;
			this.#handlePress = null;
			// A tap is handled by the click that follows it (which also covers the keyboard).
			if (!press?.isDrag) return;
			this.#swallowNextClick();
			this.#finish();
		},
		onpointercancel: () => {
			this.#handlePress = null;
			this.distance = null;
		},
		onclick: () => {
			if (this.#ignoreClick) return;
			this.#panel.toggleSheet();
		}
	};

	/**
	 * Attachment for the sheet's scrolling list (`{@attach drag.pullDown}`): pulling it down
	 * while it's scrolled to the top drags the sheet down.
	 *
	 * Touch uses touch events, added here as non-passive: that's the only way to stop the
	 * browser's own scroll once the pull is recognized (Svelte's `ontouchmove` is passive).
	 * A mouse or pen uses pointer events.
	 */
	readonly pullDown = (list: HTMLElement) => {
		/** Where the current touch started, or null when this touch can't pull the sheet. */
		let touchStartY: number | null = null;
		/** True once the current touch has been recognized as a pull (and not a scroll). */
		let touchPulling = false;
		/** The mouse/pen press in progress on the list, or null. */
		let mousePress: { startY: number; isDrag: boolean } | null = null;

		const onTouchStart = (event: TouchEvent) => {
			touchPulling = false;
			touchStartY =
				this.#panel.sheetExpanded && event.touches.length === 1 ? event.touches[0].clientY : null;
		};

		const onTouchMove = (event: TouchEvent) => {
			if (touchStartY === null) return;
			const distance = event.touches[0].clientY - touchStartY;
			if (!touchPulling) {
				// Only a pull down from the very top moves the sheet; anything else scrolls.
				if (list.scrollTop > 0 || distance < 0) {
					touchStartY = null;
					return;
				}
				if (distance === 0) return;
				touchPulling = true;
			}
			if (event.cancelable) event.preventDefault();
			this.distance = Math.max(0, distance);
		};

		const onTouchEnd = () => {
			if (touchPulling) this.#finish();
			touchStartY = null;
			touchPulling = false;
		};

		const onTouchCancel = () => {
			if (touchPulling) this.distance = null;
			touchStartY = null;
			touchPulling = false;
		};

		const onPointerDown = (event: PointerEvent) => {
			if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return;
			if (!this.#panel.sheetExpanded || list.scrollTop > 0) return;
			mousePress = { startY: event.clientY, isDrag: false };
		};

		const onPointerMove = (event: PointerEvent) => {
			if (!mousePress) return;
			const distance = event.clientY - mousePress.startY;
			if (!mousePress.isDrag) {
				// Moving up first, or a tiny wobble, is not a pull.
				if (distance < -DRAG_THRESHOLD) mousePress = null;
				if (!mousePress || distance < DRAG_THRESHOLD) return;
				mousePress.isDrag = true;
				list.setPointerCapture(event.pointerId);
				// Dragging with a mouse would otherwise select the list's text.
				list.style.userSelect = 'none';
				window.getSelection()?.removeAllRanges();
			}
			this.distance = Math.max(0, distance);
		};

		const onPointerUp = () => {
			const press = mousePress;
			mousePress = null;
			if (!press?.isDrag) return;
			list.style.userSelect = '';
			this.#swallowNextClick();
			this.#finish();
		};

		const onPointerCancel = () => {
			if (mousePress?.isDrag) this.distance = null;
			mousePress = null;
			list.style.userSelect = '';
		};

		// Runs before any list item's own click handler, so a drag doesn't also click it.
		const onClickCapture = (event: MouseEvent) => {
			if (!this.#ignoreClick) return;
			event.preventDefault();
			event.stopPropagation();
		};

		list.addEventListener('touchstart', onTouchStart, { passive: true });
		list.addEventListener('touchmove', onTouchMove, { passive: false });
		list.addEventListener('touchend', onTouchEnd);
		list.addEventListener('touchcancel', onTouchCancel);
		list.addEventListener('pointerdown', onPointerDown);
		list.addEventListener('pointermove', onPointerMove);
		list.addEventListener('pointerup', onPointerUp);
		list.addEventListener('pointercancel', onPointerCancel);
		list.addEventListener('click', onClickCapture, { capture: true });

		return () => {
			list.removeEventListener('touchstart', onTouchStart);
			list.removeEventListener('touchmove', onTouchMove);
			list.removeEventListener('touchend', onTouchEnd);
			list.removeEventListener('touchcancel', onTouchCancel);
			list.removeEventListener('pointerdown', onPointerDown);
			list.removeEventListener('pointermove', onPointerMove);
			list.removeEventListener('pointerup', onPointerUp);
			list.removeEventListener('pointercancel', onPointerCancel);
			list.removeEventListener('click', onClickCapture, { capture: true });
		};
	};
}
