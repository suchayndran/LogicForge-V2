/**
 * Accessible modal dialogs built on native <dialog> (focus trap, Escape key, backdrop).
 */

import { el } from './dom.js';
import { icon } from './icons.js';
import { MAX_PROJECT_DESC_LENGTH, MAX_PROJECT_NAME_LENGTH } from '../../core/project/schema.js';

function createDialogFrame({ title, bodyNodes, footerNodes, onClose }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lf-modal';
  dialog.setAttribute('aria-labelledby', 'lf-modal-title');

  const closeBtn = el('button', {
    type: 'button',
    className: 'btn btn-ghost btn-icon sm',
    'aria-label': 'Close dialog',
    onclick: () => dialog.close('cancel'),
  }, [icon('close', { size: 'sm' })]);

  const header = el('div', { className: 'lf-modal-header' }, [
    el('h3', { id: 'lf-modal-title', textContent: title }),
    closeBtn,
  ]);

  const body = el('div', { className: 'lf-modal-body' }, bodyNodes);
  const footer = el('div', { className: 'lf-modal-footer' }, footerNodes);

  dialog.append(header, body, footer);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close('cancel');
    }
  });

  dialog.addEventListener('close', () => {
    if (onClose) onClose(dialog.returnValue);
    dialog.remove();
  });

  document.body.appendChild(dialog);
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }

  return dialog;
}

/**
 * Shows a confirmation modal and resolves to true if confirmed.
 * @param {{ title: string, message: string, confirmLabel?: string, cancelLabel?: string, danger?: boolean }} options
 * @returns {Promise<boolean>}
 */
export function openConfirmModal({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
}) {
  return new Promise((resolve) => {
    let dialogRef = null;
    const cancelBtn = el('button', {
      type: 'button',
      className: 'btn',
      onclick: () => dialogRef?.close('cancel'),
    }, [cancelLabel]);

    const confirmBtn = el('button', {
      type: 'button',
      className: danger ? 'btn btn-danger' : 'btn btn-primary',
      onclick: () => dialogRef?.close('confirm'),
    }, [confirmLabel]);

    dialogRef = createDialogFrame({
      title,
      bodyNodes: [el('p', { className: 'field-hint', style: 'font-size:0.875rem;color:var(--text-secondary)', textContent: message })],
      footerNodes: [cancelBtn, confirmBtn],
      onClose: (result) => resolve(result === 'confirm'),
    });

    confirmBtn.focus();
  });
}

/**
 * Shows a form modal to create or edit project name & description.
 * @param {{ title: string, submitLabel?: string, initialName?: string, initialDescription?: string }} options
 * @returns {Promise<{ name: string, description: string } | null>}
 */
export function openProjectFormModal({
  title,
  submitLabel = 'Create Project',
  initialName = '',
  initialDescription = '',
}) {
  return new Promise((resolve) => {
    let submitted = null;
    let dialogRef = null;

    const nameInput = /** @type {HTMLInputElement} */ (el('input', {
      type: 'text',
      id: 'proj-name-input',
      className: 'input',
      value: initialName,
      maxLength: String(MAX_PROJECT_NAME_LENGTH),
      placeholder: 'e.g., 4-Bit Ripple Carry Adder',
      required: true,
    }));

    const descInput = /** @type {HTMLTextAreaElement} */ (el('textarea', {
      id: 'proj-desc-input',
      className: 'textarea',
      maxLength: String(MAX_PROJECT_DESC_LENGTH),
      placeholder: 'Optional notes about this circuit or analysis experiment…',
    }));
    descInput.value = initialDescription;

    const errorEl = el('p', { className: 'field-error', role: 'alert', hidden: true });

    const form = el('form', {
      id: 'lf-project-form',
      className: 'field',
      style: 'gap:1rem',
      novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        if (!name) {
          errorEl.textContent = 'Please enter a project name.';
          errorEl.hidden = false;
          nameInput.focus();
          return;
        }
        errorEl.hidden = true;
        submitted = {
          name,
          description: descInput.value.trim(),
        };
        dialogRef?.close('submit');
      },
    }, [
      el('div', { className: 'field' }, [
        el('label', { className: 'field-label', for: 'proj-name-input', textContent: 'Project Name' }),
        nameInput,
        errorEl,
      ]),
      el('div', { className: 'field' }, [
        el('label', { className: 'field-label', for: 'proj-desc-input', textContent: 'Description (optional)' }),
        descInput,
        el('span', { className: 'field-hint', textContent: 'Stored locally in your browser using schema v1.0.0.' }),
      ]),
    ]);

    const cancelBtn = el('button', {
      type: 'button',
      className: 'btn',
      onclick: () => dialogRef?.close('cancel'),
    }, ['Cancel']);

    const submitBtn = el('button', {
      type: 'submit',
      form: 'lf-project-form',
      className: 'btn btn-primary',
    }, [submitLabel]);

    dialogRef = createDialogFrame({
      title,
      bodyNodes: [form],
      footerNodes: [cancelBtn, submitBtn],
      onClose: () => resolve(submitted),
    });

    nameInput.focus();
  });
}
