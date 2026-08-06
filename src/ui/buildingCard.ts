import type { BuildingNodeData } from '../buildingNodes';
import { soundFX } from '../audioEffects';

export class BuildingCardManager {
  private containerEl!: HTMLElement;

  constructor() {
    this.createCardElement();
  }

  private createCardElement() {
    this.containerEl = document.createElement('div');
    this.containerEl.className = 'building-card-overlay hidden';
    document.getElementById('app')!.appendChild(this.containerEl);
  }

  public showCard(node: BuildingNodeData, onFocusCamera: () => void) {
    soundFX.playClick();

    const headersHtml = node.httpHeaders
      ? `
        <div style="margin-top:10px;">
          <b style="font-size:0.8rem; color:var(--yellow);">🔑 HTTP Request Headers:</b>
          <pre style="margin-top:4px;"><code>${Object.entries(node.httpHeaders)
            .map(([k, v]) => `<span style="color:#2FD4C4">${k}</span>: <span style="color:#FFA94D">${v}</span>`)
            .join('\n')}</code></pre>
        </div>`
      : '';

    const payloadHtml = node.samplePayload
      ? `
        <div style="margin-top:10px;">
          <b style="font-size:0.8rem; color:var(--green);">📦 Sample JSON Payload:</b>
          <pre style="margin-top:4px;"><code>${this.escapeHtml(JSON.stringify(node.samplePayload, null, 2))}</code></pre>
        </div>`
      : '';

    this.containerEl.innerHTML = `
      <div class="card-content" style="border-top-color: ${node.color}">
        <button class="card-close" id="btnCloseCard">✕</button>
        <div class="card-header">
          <span class="card-icon">${node.icon}</span>
          <div>
            <h3>${node.name}</h3>
            <p class="card-sub">${node.sub}</p>
          </div>
        </div>

        <div class="card-path">📁 <code>${node.codePath}</code></div>

        <div class="card-body">
          <p><b>What it does:</b> ${node.description}</p>
          <p style="margin-top: 6px;"><b>Why:</b> ${node.why}</p>
        </div>

        ${headersHtml}
        ${payloadHtml}

        <div class="card-code">
          <b style="font-size:0.8rem; color:var(--purple);">💻 C# Implementation:</b>
          <pre style="margin-top:4px;"><code>${this.escapeHtml(node.csharpCode)}</code></pre>
        </div>

        <div class="card-tags">
          ${node.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
        </div>

        <div class="card-actions">
          <button class="btn primary" id="btnFocusCam">🎥 Zoom Camera to Building</button>
        </div>
      </div>
    `;

    this.containerEl.classList.remove('hidden');

    document.getElementById('btnCloseCard')?.addEventListener('click', () => {
      this.hideCard();
    });

    document.getElementById('btnFocusCam')?.addEventListener('click', () => {
      onFocusCamera();
      this.hideCard();
    });
  }

  public hideCard() {
    this.containerEl.classList.add('hidden');
  }

  private escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
