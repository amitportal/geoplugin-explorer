// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Contextual Help Tooltips (`?`), Top-Right Help Popover, and Bilingual Interactive Quick Tour
 * for GeoPlugin & NISAR-TESSERA Explorer.
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

import { getPack, type LangId, type TourStepDef } from '../i18n/translations';
import type { TabId } from '../workbench/deepLinks';

const TOUR_SEEN_KEY = 'geoplugin_quick_tour_seen_v1';

export interface TourAndHelpController {
  startTour: (stepIndex?: number) => void;
  closeTour: () => void;
  openGlossary: () => void;
  closeGlossary: () => void;
  refreshLanguage: () => void;
}

export function initTourAndHelp(opts: {
  getLang: () => LangId;
  activateTab: (tab: TabId, silent?: boolean) => void;
}): TourAndHelpController {
  let activeStep = -1;
  let highlightedEl: HTMLElement | null = null;
  let tooltipPopover: HTMLDivElement | null = null;
  let activeTipTrigger: HTMLElement | null = null;

  // Ensure singleton overlay elements exist in document.body
  let backdrop = document.getElementById('tour-backdrop') as HTMLDivElement | null;
  let card = document.getElementById('tour-card') as HTMLDivElement | null;
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'tour-backdrop';
    backdrop.className = 'tour-backdrop';
    backdrop.style.display = 'none';
    document.body.appendChild(backdrop);
  }
  if (!card) {
    card = document.createElement('div');
    card.id = 'tour-card';
    card.className = 'tour-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.style.display = 'none';
    document.body.appendChild(card);
  }
  if (!tooltipPopover) {
    tooltipPopover = document.createElement('div');
    tooltipPopover.id = 'floating-help-tip';
    tooltipPopover.className = 'floating-help-tip';
    tooltipPopover.setAttribute('role', 'tooltip');
    tooltipPopover.style.display = 'none';
    document.body.appendChild(tooltipPopover);
  }

  let glossaryBackdrop = document.getElementById('glossary-backdrop') as HTMLDivElement | null;
  let glossaryModal = document.getElementById('glossary-modal') as HTMLDivElement | null;
  if (!glossaryBackdrop) {
    glossaryBackdrop = document.createElement('div');
    glossaryBackdrop.id = 'glossary-backdrop';
    glossaryBackdrop.className = 'glossary-backdrop';
    glossaryBackdrop.style.display = 'none';
    document.body.appendChild(glossaryBackdrop);
  }
  if (!glossaryModal) {
    glossaryModal = document.createElement('div');
    glossaryModal.id = 'glossary-modal';
    glossaryModal.className = 'glossary-modal';
    glossaryModal.setAttribute('role', 'dialog');
    glossaryModal.setAttribute('aria-modal', 'true');
    glossaryModal.style.display = 'none';
    document.body.appendChild(glossaryModal);
  }

  const renderGlossaryContent = () => {
    if (!glossaryModal) return;
    const pack = getPack(opts.getLang());
    glossaryModal.innerHTML = `
      <div class="glossary-header">
        <div>
          <h3 style="margin:0 0 3px;">${pack.glossaryTitle}</h3>
          <div style="font-size:12.8px; color:var(--muted);">${pack.glossarySubtitle}</div>
        </div>
        <button id="btn-glossary-x" class="tour-close-x" type="button" aria-label="${pack.glossaryClose}">&times;</button>
      </div>
      <div class="glossary-list">
        ${pack.glossaryItems
          .map(
            (item) => `
          <div class="glossary-item">
            <strong>${item.term}</strong>
            <p>${item.body}</p>
          </div>
        `,
          )
          .join('')}
      </div>
      <div style="display:flex; justify-content:flex-end; margin-top:12px;">
        <button id="btn-glossary-close" class="btn btn-primary" type="button">${pack.glossaryClose}</button>
      </div>
    `;
    document.getElementById('btn-glossary-x')?.addEventListener('click', closeGlossary);
    document.getElementById('btn-glossary-close')?.addEventListener('click', closeGlossary);
  };

  const openGlossary = () => {
    hideHelpDropdown();
    hideFloatingTip();
    renderGlossaryContent();
    if (glossaryBackdrop) glossaryBackdrop.style.display = 'block';
    if (glossaryModal) glossaryModal.style.display = 'flex';
  };

  const closeGlossary = () => {
    if (glossaryBackdrop) glossaryBackdrop.style.display = 'none';
    if (glossaryModal) glossaryModal.style.display = 'none';
  };
  glossaryBackdrop.addEventListener('click', closeGlossary);

  const markTourSeen = () => {
    try {
      localStorage.setItem(TOUR_SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
    const banner = document.getElementById('first-visit-tour-banner');
    if (banner) banner.style.display = 'none';
  };

  const hideHelpDropdown = () => {
    const dd = document.getElementById('help-dropdown');
    const btn = document.getElementById('btn-help-toggle');
    if (dd) dd.style.display = 'none';
    if (btn) btn.setAttribute('aria-expanded', 'false');
  };

  const hideFloatingTip = () => {
    if (tooltipPopover) tooltipPopover.style.display = 'none';
    activeTipTrigger = null;
  };

  const showFloatingTip = (trigger: HTMLElement) => {
    if (!tooltipPopover) return;
    const tipKey = trigger.dataset.tip;
    if (!tipKey) return;
    const pack = getPack(opts.getLang());
    const text = pack.tips[tipKey];
    if (!text) return;

    activeTipTrigger = trigger;
    tooltipPopover.textContent = text;
    tooltipPopover.style.display = 'block';

    const rect = trigger.getBoundingClientRect();
    const popW = Math.min(320, window.innerWidth - 24);
    tooltipPopover.style.maxWidth = `${popW}px`;
    const popRect = tooltipPopover.getBoundingClientRect();

    let left = rect.left + rect.width / 2 - popRect.width / 2;
    left = Math.max(12, Math.min(window.innerWidth - popRect.width - 12, left));
    let top = rect.bottom + 8;
    if (top + popRect.height > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popRect.height - 8);
    }
    tooltipPopover.style.left = `${Math.round(left)}px`;
    tooltipPopover.style.top = `${Math.round(top)}px`;
  };

  // Global delegated hover / focus / click handlers for `.help-tip` badges
  document.addEventListener('mouseover', (ev) => {
    const el = (ev.target as HTMLElement | null)?.closest?.('.help-tip') as HTMLElement | null;
    if (el) showFloatingTip(el);
  });
  document.addEventListener('mouseout', (ev) => {
    const el = (ev.target as HTMLElement | null)?.closest?.('.help-tip') as HTMLElement | null;
    if (el && activeTipTrigger === el) hideFloatingTip();
  });
  document.addEventListener('focusin', (ev) => {
    const el = (ev.target as HTMLElement | null)?.closest?.('.help-tip') as HTMLElement | null;
    if (el) showFloatingTip(el);
  });
  document.addEventListener('focusout', (ev) => {
    const el = (ev.target as HTMLElement | null)?.closest?.('.help-tip') as HTMLElement | null;
    if (el && activeTipTrigger === el) hideFloatingTip();
  });
  document.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    const tipEl = target?.closest?.('.help-tip') as HTMLElement | null;
    if (tipEl) {
      ev.preventDefault();
      ev.stopPropagation();
      if (activeTipTrigger === tipEl && tooltipPopover?.style.display === 'block') {
        hideFloatingTip();
      } else {
        showFloatingTip(tipEl);
      }
      return;
    }
    if (activeTipTrigger) hideFloatingTip();

    // Close Help dropdown on outside click
    const helpWrap = target?.closest?.('#help-menu-wrap');
    if (!helpWrap) hideHelpDropdown();
  });

  const clearHighlight = () => {
    if (highlightedEl) {
      highlightedEl.classList.remove('tour-highlight-target');
      highlightedEl = null;
    }
    document.querySelector('.top-nav-shell')?.classList.remove('tour-elevated-header');
  };

  const positionCardNearTarget = (target: HTMLElement | null) => {
    if (!card) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(410, vw - 24);
    card.style.width = `${cardW}px`;
    const cardRect = card.getBoundingClientRect();

    if (!target) {
      card.style.left = `${Math.round((vw - cardW) / 2)}px`;
      card.style.top = `${Math.round(Math.max(80, (vh - cardRect.height) / 2))}px`;
      return;
    }

    const r = target.getBoundingClientRect();
    let left = r.left + r.width / 2 - cardW / 2;
    left = Math.max(12, Math.min(vw - cardW - 12, left));

    // Prefer below target; if crowded, place above; otherwise center vertically with safe margin
    let top = r.bottom + 14;
    if (top + cardRect.height > vh - 14) {
      top = r.top - cardRect.height - 14;
    }
    if (top < 14 || top + cardRect.height > vh - 14) {
      top = Math.max(18, Math.min(vh - cardRect.height - 18, vh - cardRect.height - 28));
    }
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
  };

  const renderTourStep = () => {
    if (activeStep < 0 || !backdrop || !card) return;
    const pack = getPack(opts.getLang());
    const steps: TourStepDef[] = pack.tourSteps;
    if (activeStep >= steps.length) {
      closeTour();
      return;
    }
    const step = steps[activeStep];
    opts.activateTab(step.tab, true);

    clearHighlight();
    const target = document.querySelector<HTMLElement>(step.selector);
    if (target) {
      target.classList.add('tour-highlight-target');
      highlightedEl = target;
      const topNav = target.closest('.top-nav-shell');
      const isStickyTop = topNav !== null;
      if (isStickyTop) {
        topNav.classList.add('tour-elevated-header');
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    const isFirst = activeStep === 0;
    const isLast = activeStep === steps.length - 1;

    card.innerHTML = `
      <div class="tour-card-top">
        <span class="tour-step-pill">${pack.tourStepOf(activeStep + 1, steps.length)}</span>
        <button id="btn-tour-close" class="tour-close-x" type="button" aria-label="${pack.tourSkip}">&times;</button>
      </div>
      <h3 class="tour-card-title">${step.title}</h3>
      <p class="tour-card-body">${step.body}</p>
      <div class="tour-card-actions">
        <button id="btn-tour-skip" class="btn" type="button">${pack.tourSkip}</button>
        <div style="display:flex; gap:8px;">
          <button id="btn-tour-back" class="btn" type="button" ${isFirst ? 'disabled' : ''}>${pack.tourBack}</button>
          <button id="btn-tour-next" class="btn btn-primary" type="button">${isLast ? pack.tourFinish : pack.tourNext}</button>
        </div>
      </div>
    `;

    backdrop.style.display = 'block';
    card.style.display = 'block';

    // Position after smooth scroll settles (and immediately once)
    positionCardNearTarget(target);
    setTimeout(() => {
      if (activeStep >= 0) positionCardNearTarget(highlightedEl);
    }, 260);

    document.getElementById('btn-tour-close')?.addEventListener('click', closeTour);
    document.getElementById('btn-tour-skip')?.addEventListener('click', closeTour);
    document.getElementById('btn-tour-back')?.addEventListener('click', () => {
      if (activeStep > 0) {
        activeStep -= 1;
        renderTourStep();
      }
    });
    document.getElementById('btn-tour-next')?.addEventListener('click', () => {
      if (activeStep < steps.length - 1) {
        activeStep += 1;
        renderTourStep();
      } else {
        closeTour();
      }
    });
  };

  const closeTour = () => {
    activeStep = -1;
    clearHighlight();
    if (backdrop) backdrop.style.display = 'none';
    if (card) card.style.display = 'none';
    markTourSeen();
  };

  const startTour = (stepIndex = 0) => {
    hideHelpDropdown();
    hideFloatingTip();
    markTourSeen();
    activeStep = Math.max(0, stepIndex);
    renderTourStep();
  };

  // Wire top-right Help button & menu actions
  const helpBtn = document.getElementById('btn-help-toggle');
  const helpDropdown = document.getElementById('help-dropdown');
  helpBtn?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!helpDropdown) return;
    const isOpen = helpDropdown.style.display === 'block';
    helpDropdown.style.display = isOpen ? 'none' : 'block';
    helpBtn.setAttribute('aria-expanded', String(!isOpen));
  });

  document.getElementById('btn-help-start-tour')?.addEventListener('click', () => startTour(0));
  document.getElementById('btn-home-start-tour')?.addEventListener('click', () => startTour(0));
  document.getElementById('btn-help-open-glossary')?.addEventListener('click', openGlossary);
  document.getElementById('btn-home-open-glossary')?.addEventListener('click', openGlossary);
  document.getElementById('btn-first-visit-start')?.addEventListener('click', () => startTour(0));
  document.getElementById('btn-first-visit-dismiss')?.addEventListener('click', markTourSeen);

  document.querySelectorAll<HTMLButtonElement>('[data-help-jump-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      const tab = b.dataset.helpJumpTab as TabId;
      hideHelpDropdown();
      opts.activateTab(tab, false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  backdrop.addEventListener('click', closeTour);
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (activeStep >= 0) closeTour();
      closeGlossary();
      hideHelpDropdown();
      hideFloatingTip();
    }
  });
  window.addEventListener('resize', () => {
    if (activeStep >= 0) positionCardNearTarget(highlightedEl);
    hideFloatingTip();
  });

  // Show gentle non-blocking welcome tour banner on very first visit
  let seen = false;
  try {
    seen = localStorage.getItem(TOUR_SEEN_KEY) === '1';
  } catch {
    seen = false;
  }
  const firstVisitBanner = document.getElementById('first-visit-tour-banner');
  if (firstVisitBanner) {
    firstVisitBanner.style.display = seen ? 'none' : 'flex';
  }

  return {
    startTour,
    closeTour,
    openGlossary,
    closeGlossary,
    refreshLanguage() {
      if (activeStep >= 0) renderTourStep();
      if (glossaryModal?.style.display === 'flex') renderGlossaryContent();
      if (activeTipTrigger && tooltipPopover?.style.display === 'block') {
        showFloatingTip(activeTipTrigger);
      }
    },
  };
}
