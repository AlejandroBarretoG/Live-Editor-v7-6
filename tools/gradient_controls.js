/**
 * gradient_controls.js
 * Gestiona los controles para fondos sólidos y degradados.
 * VERSIÓN FINAL: Corregido el bug que creaba paradas de color extra.
 */
(function() {
    'use strict';
    window.EditorTools = window.EditorTools || {};

    class GradientControls {
        constructor(options) {
            this.inspectorCore = options.inspectorCore;
            this.historyManager = options.historyManager;
            this.currentElement = null;
            this.gradients = [];
            this.solidState = { color: '#000000', alpha: 1 };
            this.blendMode = 'normal';
        }

        init(container) {
            this.container = container;
            const blendModes = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'];
            let blendOptions = blendModes.map(m => `<option value="${m}">${m}</option>`).join('');
            
            const html = `
                <div class="flex items-center border rounded-md p-0.5 text-xs mb-2"><button data-mode="solid" class="w-1/2 px-2 py-0.5 rounded-md active">Sólido</button><button data-mode="gradient" class="w-1/2 px-2 py-0.5 rounded-md">Degradado</button></div>
                <div data-content="solid" class="space-y-2"><div class="flex items-center space-x-2"><label class="text-xs w-1/4">Color:</label><input type="color" id="solid-bg-color" class="w-1/4 h-7 p-0 border-none"></div><div class="flex items-center space-x-2"><label class="text-xs w-1/4">Opacidad:</label><input type="range" id="solid-bg-alpha" min="0" max="1" step="0.01" class="w-3/4"></div></div>
                <div data-content="gradient" class="hidden"><div class="flex items-center space-x-2 text-xs mb-2"><label class="w-1/3">Modo Fusión:</label><select id="blend-mode-select" class="w-2/3 p-1 border rounded">${blendOptions}</select></div><div id="gradient-list-container" class="space-y-2 border-t pt-2"></div><button id="add-gradient-btn" class="w-full text-xs mt-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200">+ Añadir Degradado</button></div>`;
            container.innerHTML = html;

            this.solidBtn = container.querySelector('[data-mode="solid"]'); this.gradientBtn = container.querySelector('[data-mode="gradient"]'); this.solidContent = container.querySelector('[data-content="solid"]'); this.gradientContent = container.querySelector('[data-content="gradient"]'); this.solidColorInput = container.querySelector('#solid-bg-color'); this.solidAlphaSlider = container.querySelector('#solid-bg-alpha'); this.gradientListContainer = container.querySelector('#gradient-list-container'); this.addGradientBtn = container.querySelector('#add-gradient-btn'); this.blendModeSelect = container.querySelector('#blend-mode-select');

            this.solidBtn.addEventListener('click', () => this.setMode('solid')); this.gradientBtn.addEventListener('click', () => this.setMode('gradient')); this.solidColorInput.addEventListener('input', (e) => { this.solidState.color = e.target.value; this.applySolidColor(); }); this.solidAlphaSlider.addEventListener('input', (e) => { this.solidState.alpha = parseFloat(e.target.value); this.applySolidColor(); }); this.addGradientBtn.addEventListener('click', () => this.addGradient()); this.blendModeSelect.addEventListener('change', (e) => { this.blendMode = e.target.value; this.applyStyles(); });
        }
        
        applyStyles() {
            if (!this.currentElement) return;
            const blendModes = this.gradients.map(() => this.blendMode).join(', ');
            this.currentElement.style.backgroundBlendMode = blendModes;
            if (this.solidBtn.classList.contains('active')) { this.applySolidColor(false); } else { this.applyAllGradients(false); }
            this.historyManager.saveState();
        }

        hexToRgba(hex, alpha) {
            const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
        
        setMode(mode) {
            this.solidBtn.classList.toggle('active', mode === 'solid'); this.gradientBtn.classList.toggle('active', mode === 'gradient'); this.solidContent.classList.toggle('hidden', mode !== 'solid'); this.gradientContent.classList.toggle('hidden', mode === 'solid');
            if (!this.currentElement) return;
            if (mode === 'solid') { this.currentElement.style.backgroundImage = 'none'; this.applyStyles(); } else { if (this.gradients.length === 0) this.addGradient(); else this.applyStyles(); }
        }

        applySolidColor(save = true) {
            if (!this.currentElement) return;
            this.currentElement.style.backgroundColor = this.hexToRgba(this.solidState.color, this.solidState.alpha);
            if (save) this.historyManager.saveState();
        }

        addGradient() {
            this.gradients.push({ type: 'linear', angle: 180, shape: 'ellipse', position: 'center', stops: [{ color: 'rgba(255,255,255,1)', pos: 0 }, { color: 'rgba(0,0,0,1)', pos: 100 }] });
            this.renderGradients(); this.applyStyles();
        }

        applyAllGradients(save = true) {
            if (!this.currentElement) return;
            this.currentElement.style.backgroundColor = 'transparent';
            const gradientStrings = this.gradients.map(grad => {
                const stopsString = grad.stops.map(s => `${s.color} ${s.pos}%`).join(', ');
                switch (grad.type) {
                    case 'radial': return `radial-gradient(${grad.shape || 'circle'} at ${grad.position || 'center'}, ${stopsString})`;
                    case 'conic': return `conic-gradient(from ${grad.angle || 0}deg at ${grad.position || 'center'}, ${stopsString})`;
                    default: return `linear-gradient(${grad.angle || 180}deg, ${stopsString})`;
                }
            });
            this.currentElement.style.backgroundImage = gradientStrings.join(', ');
            if (save) this.historyManager.saveState();
        }

        renderGradients() {
            this.gradientListContainer.innerHTML = '';
            this.gradients.forEach((grad, index) => this.gradientListContainer.appendChild(this.createSingleGradientUI(grad, index)));
        }
        
        createSingleGradientUI(grad, index) {
            const wrapper = document.createElement('div');
            wrapper.className = 'p-2 border rounded bg-gray-50 text-xs relative space-y-2';
            const type = grad.type || 'linear', angle = grad.angle || 0, shape = grad.shape || 'circle', position = grad.position || 'center';
            const positionOptions = ['center', 'top', 'bottom', 'left', 'right', 'top left', 'top center', 'top right', 'bottom left', 'bottom center', 'bottom right'];
            let positionSelectHTML = positionOptions.map(opt => `<option value="${opt}" ${position === opt ? 'selected' : ''}>${opt.charAt(0).toUpperCase() + opt.slice(1)}</option>`).join('');
            
            wrapper.innerHTML = `
                <button data-remove-index="${index}" class="absolute top-0 right-1 text-gray-400 hover:text-red-500 font-bold">&times;</button>
                <div class="flex items-center space-x-2"><label class="w-1/4">Tipo:</label><select data-prop="type" class="w-3/4 p-1 border rounded"><option value="linear" ${type === 'linear' ? 'selected' : ''}>Linear</option><option value="radial" ${type === 'radial' ? 'selected' : ''}>Radial</option><option value="conic" ${type === 'conic' ? 'selected' : ''}>Conic</option></select></div>
                <div class="flex items-center space-x-2" data-control="angle" style="display:${type === 'radial' ? 'none' : 'flex'}"><label class="w-1/4">Ángulo:</label><input type="number" value="${angle}" data-prop="angle" class="w-3/4 p-1 border rounded"></div>
                <div class="flex items-center space-x-2" data-control="shape" style="display:${type === 'radial' ? 'flex' : 'none'}"><label class="w-1/4">Forma:</label><select data-prop="shape" class="w-3/4 p-1 border rounded"><option value="circle" ${shape === 'circle' ? 'selected' : ''}>Círculo</option><option value="ellipse" ${shape === 'ellipse' ? 'selected' : ''}>Elipse</option></select></div>
                <div class="flex items-center space-x-2" data-control="position" style="display:${type === 'linear' ? 'none' : 'flex'}"><label class="w-1/4">Posición:</label><select data-prop="position" class="w-3/4 p-1 border rounded">${positionSelectHTML}</select></div>
                <div class="mt-2 space-y-1 border-t pt-2" data-stops-container></div>
                <button data-add-stop class="w-full text-xs mt-2 py-1 bg-gray-200 rounded hover:bg-gray-300">+ Parada</button>`;
                
            const typeSelect = wrapper.querySelector('[data-prop="type"]');
            typeSelect.addEventListener('change', (e) => { grad.type = e.target.value; this.renderGradients(); this.applyStyles(); });
            wrapper.querySelector(`[data-prop="angle"]`).addEventListener('input', e => { grad.angle = e.target.value; this.applyStyles(); });
            ['shape', 'position'].forEach(prop => { wrapper.querySelector(`[data-prop="${prop}"]`).addEventListener('change', e => { grad[prop] = e.target.value; this.applyStyles(); }); });
            
            const stopsContainer = wrapper.querySelector('[data-stops-container]');
            grad.stops.forEach((stop, stopIndex) => stopsContainer.appendChild(this.createStopUI(grad, stop, stopIndex)));
            wrapper.querySelector('[data-remove-index]').addEventListener('click', () => { this.gradients.splice(index, 1); this.renderGradients(); this.applyStyles(); });
            wrapper.querySelector('[data-add-stop]').addEventListener('click', () => { grad.stops.push({ color: 'rgba(0,0,0,1)', pos: 100 }); this.renderGradients(); this.applyStyles(); });
            return wrapper;
        }
        
        createStopUI(grad, stop, stopIndex) {
            const stopWrapper = document.createElement('div');
            stopWrapper.className = 'flex items-center space-x-2';
            const { hex, alpha } = this.colorToHexAndAlpha(stop.color);
            stopWrapper.innerHTML = `
                <input type="color" value="${hex}" class="w-6 h-6 p-0 border-none">
                <input type="range" min="0" max="1" step="0.01" value="${alpha}" class="w-1/3" title="Opacidad">
                <input type="range" min="0" max="100" value="${stop.pos}" class="w-2/3">
                <span class="w-10 text-right text-xs">${stop.pos}%</span>
                <button class="text-red-500 font-bold">&times;</button>`;
            
            const [colorInput, alphaInput, posInput, posLabel, removeBtn] = stopWrapper.children;
            const updateColor = () => { stop.color = this.hexToRgba(colorInput.value, alphaInput.value); this.applyStyles(); };
            colorInput.addEventListener('input', updateColor);
            alphaInput.addEventListener('input', updateColor);
            posInput.addEventListener('input', (e) => { const newPos = parseInt(e.target.value); stop.pos = newPos; posLabel.textContent = `${newPos}%`; this.applyStyles(); });
            removeBtn.addEventListener('click', () => { if (grad.stops.length > 2) { grad.stops.splice(stopIndex, 1); this.renderGradients(); this.applyStyles(); } });
            return stopWrapper;
        }
        
        colorToHexAndAlpha(colorString) {
            if (!colorString) return { hex: '#000000', alpha: 1 };
            const temp = document.createElement('div');
            temp.style.color = colorString;
            document.body.appendChild(temp);
            const computedRgba = window.getComputedStyle(temp).color;
            document.body.removeChild(temp);
            const parts = computedRgba.match(/[\d.]+/g);
            if (!parts || parts.length < 3) return { hex: '#000000', alpha: 1 };
            const [r, g, b, a] = parts.map(Number);
            const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
            return { hex, alpha: a !== undefined ? a : 1 };
        }

        _parseSingleGradient(bgImage) {
            try {
                const typeMatch = bgImage.match(/(linear|radial|conic)-gradient/);
                if (!typeMatch) return null;
                const type = typeMatch[1];
                const contentMatch = bgImage.match(new RegExp(`${type}-gradient\\((.*)\\)`, 's'));
                if (!contentMatch) return null;
                let content = contentMatch[1];
                
                const state = { type, angle: 180, shape: 'ellipse', position: 'center', stops: [] };

                if (type === 'linear') {
                    const angleMatch = content.match(/^(to\s+bottom|to\s+top|to\s+right|to\s+left|to\s+bottom\s+right|to\s+bottom\s+left|to\s+top\s+right|to\s+top\s+left|[-\d\.]+(?:deg|rad|grad|turn))/);
                    if (angleMatch) {
                        const angleStr = angleMatch[0];
                        const angleMap = { 'to bottom': 180, 'to top': 0, 'to right': 90, 'to left': 270, 'to bottom right': 135, 'to bottom left': 225, 'to top right': 45, 'to top left': 315 };
                        state.angle = angleStr.includes('deg') ? parseFloat(angleStr) || 180 : angleMap[angleStr] || 180;
                        content = content.substring(angleStr.length).replace(/^,\s*/, '');
                    }
                } else {
                    const paramsMatch = content.match(/^(?:(from\s+[-\d\.]+(?:deg|rad|grad|turn))\s*)?(?:(circle|ellipse)\s*)?(at\s+[\w\s%.-]+?)?,?/);
                    if (paramsMatch && paramsMatch[0]) {
                        if (type === 'conic' && paramsMatch[1]) state.angle = parseFloat(paramsMatch[1].replace('from ', '')) || 0;
                        if (type === 'radial' && paramsMatch[2]) state.shape = paramsMatch[2];
                        if (paramsMatch[3]) state.position = paramsMatch[3].replace('at ', '').trim();
                        content = content.substring(paramsMatch[0].length).trim();
                    }
                }
                
                // --- INICIO DE LA CORRECCIÓN ---
                const stopRegex = /(rgba?\([^)]+\)|hsla?\([^)]+\)|#[\da-fA-F]{3,8}|\b[a-zA-Z]+\b)(?:\s+([\d\.]+%))?/g;
                const keywords = ['at','to','from','circle','ellipse','closest-side','farthest-side','closest-corner','farthest-corner','top','bottom','left','right','center'];
                
                const allMatches = Array.from(content.matchAll(stopRegex));
                const filteredMatches = allMatches.filter(m => !keywords.includes(m[1].toLowerCase()));

                state.stops = filteredMatches.map(m => ({ color: m[1], pos: m[2] ? parseFloat(m[2]) : null }));
                // --- FIN DE LA CORRECCIÓN ---

                if (state.stops.length > 0) {
                    if (state.stops[0].pos === null) state.stops[0].pos = 0;
                    if (state.stops.length > 1 && state.stops[state.stops.length - 1].pos === null) state.stops[state.stops.length - 1].pos = 100;
                    state.stops.forEach((stop, index) => { if (stop.pos === null) { let prev = state.stops[index - 1]; for (let i = index + 1; i < state.stops.length; i++) { if (state.stops[i].pos !== null) { let next = state.stops[i]; let numGaps = i - (index - 1); stop.pos = prev.pos + ((next.pos - prev.pos) / numGaps); break; } } } });
                }

                if (state.stops.length < 1) return null;
                state.stops.forEach(stop => stop.pos = Math.round(stop.pos));
                return state;
            } catch (e) { console.error("Error parsing gradient:", e, "Input:", bgImage); return null; }
        }
        
        update(element) {
            this.currentElement = element;
            const computedStyle = window.getComputedStyle(element);
            const hasGradient = computedStyle.backgroundImage.includes('gradient');

            this.solidBtn.classList.toggle('active', !hasGradient); this.gradientBtn.classList.toggle('active', hasGradient); this.solidContent.classList.toggle('hidden', hasGradient); this.gradientContent.classList.toggle('hidden', !hasGradient);

            const blendModes = computedStyle.backgroundBlendMode.split(',');
            this.blendMode = blendModes[0].trim() || 'normal';
            this.blendModeSelect.value = this.blendMode;

            if (hasGradient) {
                let pDepth = 0, current = '', gradients = [];
                const bgImage = computedStyle.backgroundImage;
                for (let i = 0; i < bgImage.length; i++) { const char = bgImage[i]; if (char === '(') pDepth++; if (char === ')') pDepth--; if (char === ',' && pDepth === 0) { gradients.push(current.trim()); current = ''; } else { current += char; } }
                gradients.push(current.trim());

                this.gradients = gradients.map(s => this._parseSingleGradient(s)).filter(g => g !== null);
                this.renderGradients();
            } else {
                const { hex, alpha } = this.colorToHexAndAlpha(computedStyle.backgroundColor);
                this.solidState = { color: hex, alpha: alpha };
                this.solidColorInput.value = this.solidState.color;
                this.solidAlphaSlider.value = this.solidState.alpha;
            }
        }
    }

    window.EditorTools.GradientControls = GradientControls;
})();