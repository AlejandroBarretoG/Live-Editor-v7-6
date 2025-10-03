/**
 * border_controls.js
 * Gestiona los inputs y la lógica para modificar el borde.
 * CORRECCIÓN: Restaurado el código completo para solucionar el TypeError.
 */
(function() {
    'use strict';
    window.EditorTools = window.EditorTools || {};

    class BorderControls {
        constructor(options) {
            this.inspectorCore = options.inspectorCore;
            this.historyManager = options.historyManager;
            this.currentElement = null;
            this.inputs = {};
            this.isRadiusLinked = true;
            this.borderGradientState = null;
        }

        init(container) {
            this.container = container;
            const html = `
                <div class="space-y-3 text-xs">
                    <div class="flex items-center space-x-2">
                        <label class="w-1/3">Ancho:</label>
                        <input type="number" data-prop="borderWidth" class="w-2/3 p-1 border rounded text-center" min="0">
                    </div>
                    
                    <div class="space-y-1">
                        <div class="flex items-center justify-between">
                            <label>Radio:</label>
                            <button id="border-radius-link-btn" title="Sincronizar radios">
                                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>
                            </button>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <input type="number" data-corner="TopLeft" placeholder="Sup-Izq" class="w-full p-1 border rounded text-center" min="0">
                            <input type="number" data-corner="TopRight" placeholder="Sup-Der" class="w-full p-1 border rounded text-center" min="0">
                            <input type="number" data-corner="BottomLeft" placeholder="Inf-Izq" class="w-full p-1 border rounded text-center" min="0">
                            <input type="number" data-corner="BottomRight" placeholder="Inf-Der" class="w-full p-1 border rounded text-center" min="0">
                        </div>
                    </div>

                    <div class="flex items-center space-x-2">
                        <label class="w-1/3">Estilo:</label>
                        <select data-prop="borderStyle" class="w-2/3 p-1 border rounded">
                            <option value="none">None</option><option value="solid">Solid</option><option value="dashed">Dashed</option>
                            <option value="dotted">Dotted</option><option value="double">Double</option>
                        </select>
                    </div>

                    <div class="border rounded-md p-0.5 flex text-center text-xs">
                        <button data-bordertype="solid" class="w-1/2 rounded-sm py-1">Sólido</button>
                        <button data-bordertype="gradient" class="w-1/2 rounded-sm py-1">Degradado</button>
                    </div>

                    <div id="border-solid-controls" class="space-y-1">
                        <div class="flex items-center space-x-2">
                            <input type="color" data-prop="borderColorPicker" class="w-8 h-7 p-0 border-none">
                            <input type="range" data-prop="borderColorAlpha" class="w-full" min="0" max="1" step="0.01">
                        </div>
                    </div>

                    <div id="border-gradient-controls" class="hidden space-y-2">
                         <button id="edit-border-gradient-btn" class="w-full bg-gray-200 py-1 rounded hover:bg-gray-300">Editar Degradado</button>
                         <div id="border-gradient-editor" class="hidden p-2 border rounded bg-gray-50"></div>
                    </div>
                </div>
            `;
            this.container.innerHTML = html;
            this._initBasicControls();
            this._initRadiusControls();
            this._initBorderTypeControls();
        }

        _initBasicControls() {
            this.inputs.width = this.container.querySelector('[data-prop="borderWidth"]');
            this.inputs.style = this.container.querySelector('[data-prop="borderStyle"]');
            this.inputs.colorPicker = this.container.querySelector('[data-prop="borderColorPicker"]');
            this.inputs.colorAlpha = this.container.querySelector('[data-prop="borderColorAlpha"]');

            this.inputs.width.addEventListener('input', () => this.applyStyle('borderWidth', this.inputs.width.value ? `${this.inputs.width.value}px` : ''));
            this.inputs.style.addEventListener('change', () => this.applyStyle('borderStyle', this.inputs.style.value));

            const updateColor = () => {
                const color = this._hexToRgba(this.inputs.colorPicker.value, this.inputs.colorAlpha.value);
                this.applyStyle('borderColor', color);
            };
            this.inputs.colorPicker.addEventListener('input', updateColor);
            this.inputs.colorAlpha.addEventListener('input', updateColor);
        }

        _initRadiusControls() {
            this.inputs.radius = {};
            this.radiusLinkBtn = this.container.querySelector('#border-radius-link-btn');
            const corners = ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'];
            corners.forEach(corner => {
                const input = this.container.querySelector(`[data-corner="${corner}"]`);
                this.inputs.radius[corner] = input;

                input.addEventListener('input', () => {
                    const value = input.value;
                    if (this.isRadiusLinked) {
                        corners.forEach(c => { this.inputs.radius[c].value = value; });
                        this.applyStyle('borderRadius', value ? `${value}px` : '');
                    } else {
                        this.applyStyle(`border${corner}Radius`, value ? `${value}px` : '');
                    }
                });
            });

            this.radiusLinkBtn.addEventListener('click', () => {
                this.isRadiusLinked = !this.isRadiusLinked;
                this._updateRadiusLinkUI();
                if (this.isRadiusLinked) {
                    this.inputs.radius.TopLeft.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });
        }
        
        _initBorderTypeControls() {
            this.solidBtn = this.container.querySelector('[data-bordertype="solid"]');
            this.gradientBtn = this.container.querySelector('[data-bordertype="gradient"]');
            this.solidControls = this.container.querySelector('#border-solid-controls');
            this.gradientControls = this.container.querySelector('#border-gradient-controls');
            this.editGradientBtn = this.container.querySelector('#edit-border-gradient-btn');
            this.gradientEditor = this.container.querySelector('#border-gradient-editor');
            this.solidBtn.addEventListener('click', () => this.setBorderType('solid', true));
            this.gradientBtn.addEventListener('click', () => this.setBorderType('gradient', true));
            this.editGradientBtn.addEventListener('click', () => {
                this.gradientEditor.classList.toggle('hidden');
                if (!this.borderGradientState) {
                    this.borderGradientState = { type: 'linear', angle: 45, stops: [{ color: 'rgba(255,0,0,1)', pos: 0 }, { color: 'rgba(0,0,255,1)', pos: 100 }] };
                }
                this._renderGradientEditor();
            });
        }

        setBorderType(type, forceUpdate = false) {
            const isSolid = type === 'solid';
            this.solidBtn.classList.toggle('active-btn', isSolid);
            this.gradientBtn.classList.toggle('active-btn', !isSolid);
            this.solidControls.classList.toggle('hidden', !isSolid);
            this.gradientControls.classList.toggle('hidden', isSolid);
            
            if (forceUpdate) {
                if (isSolid) {
                    this.currentElement.style.backgroundImage = '';
                    this.currentElement.style.backgroundClip = '';
                    this.currentElement.style.backgroundOrigin = '';
                    this.borderGradientState = null;
                    const color = this._hexToRgba(this.inputs.colorPicker.value, this.inputs.colorAlpha.value);
                    this.applyStyle('borderColor', color);
                } else {
                    if (!this.borderGradientState) {
                        this.borderGradientState = { type: 'linear', angle: 45, stops: [{ color: 'rgba(255,0,0,1)', pos: 0 }, { color: 'rgba(0,0,255,1)', pos: 100 }] };
                    }
                    if (this.gradientEditor.classList.contains('hidden')) this.editGradientBtn.click();
                    this._applyGradientBorder();
                }
            }
        }

        _renderGradientEditor() {
            if (!this.borderGradientState) return;
            const state = this.borderGradientState;
            this.gradientEditor.innerHTML = `
                <div class="space-y-2">
                    <div><label class="text-xs">Ángulo:</label><input type="number" class="w-full p-1 border rounded" value="${state.angle}"></div>
                    <div id="border-gradient-stops"></div>
                    <button id="add-border-stop-btn" class="w-full text-xs py-1 bg-gray-300 rounded hover:bg-gray-400">+ Parada</button>
                </div>`;
            const angleInput = this.gradientEditor.querySelector('input[type="number"]');
            angleInput.addEventListener('input', (e) => { state.angle = e.target.value; this._applyGradientBorder(); });
            const stopsContainer = this.gradientEditor.querySelector('#border-gradient-stops');
            state.stops.forEach((stop, index) => { stopsContainer.appendChild(this._createStopUI(stop, index)); });
            this.gradientEditor.querySelector('#add-border-stop-btn').addEventListener('click', () => {
                state.stops.push({ color: 'rgba(0,0,0,1)', pos: 100 });
                this._renderGradientEditor();
                this._applyGradientBorder();
            });
        }

        _createStopUI(stop, index) {
            const wrapper = document.createElement('div');
            wrapper.className = "flex items-center space-x-2";
            const { hex, alpha } = this._colorToHexAndAlpha(stop.color);
            wrapper.innerHTML = `
                <input type="color" value="${hex}" class="w-6 h-6 p-0"><input type="range" min="0" max="1" step="0.01" value="${alpha}" class="w-1/3">
                <input type="range" min="0" max="100" value="${stop.pos}" class="w-2/3"><span class="w-8 text-right">${stop.pos}%</span>
                <button data-remove-stop="${index}" class="text-red-500 font-bold">&times;</button>`;
            const colorInput = wrapper.querySelector('input[type="color"]'), alphaInput = wrapper.querySelectorAll('input[type="range"]')[0], posInput = wrapper.querySelectorAll('input[type="range"]')[1];
            const update = () => {
                stop.color = this._hexToRgba(colorInput.value, alphaInput.value);
                stop.pos = posInput.value;
                wrapper.querySelector('span').textContent = `${stop.pos}%`;
                this._applyGradientBorder();
            };
            colorInput.addEventListener('input', update);
            alphaInput.addEventListener('input', update);
            posInput.addEventListener('input', update);
            wrapper.querySelector(`[data-remove-stop]`).addEventListener('click', () => {
                if (this.borderGradientState.stops.length > 2) {
                    this.borderGradientState.stops.splice(index, 1);
                    this._renderGradientEditor();
                    this._applyGradientBorder();
                }
            });
            return wrapper;
        }

        _applyGradientBorder() {
            if (!this.currentElement || !this.borderGradientState) return;
            const fillBgColor = window.getComputedStyle(this.currentElement).backgroundColor;
            const fillGradient = `linear-gradient(${fillBgColor}, ${fillBgColor})`;
            const stopsString = this.borderGradientState.stops.map(s => `${s.color} ${s.pos}%`).join(', ');
            const borderGradient = `linear-gradient(${this.borderGradientState.angle}deg, ${stopsString})`;
            this.currentElement.style.backgroundImage = `${fillGradient}, ${borderGradient}`;
            this.currentElement.style.backgroundClip = `padding-box, border-box`;
            this.currentElement.style.backgroundOrigin = `padding-box, border-box`;
            this.currentElement.style.borderColor = 'transparent';
            this.historyManager.saveState();
        }

        applyStyle(property, value) {
            if (!this.currentElement) return;
            this.currentElement.style[property] = value;
            this.historyManager.saveState();
        }
        
        update(element) {
            this.currentElement = element;
            const computedStyle = window.getComputedStyle(element);
            
            this.inputs.width.value = parseInt(computedStyle.borderWidth, 10) || '';
            this.inputs.style.value = computedStyle.borderStyle || 'none';
            
            if (computedStyle.backgroundClip === 'padding-box, border-box' || computedStyle.backgroundImage.split(',').length > 1) {
                this.setBorderType('gradient');
                const allGradients = computedStyle.backgroundImage.split(/,(?![^\(]*\))/);
                const borderGradientString = allGradients[allGradients.length - 1];
                this.borderGradientState = this._parseSingleGradient(borderGradientString.trim());
                this._renderGradientEditor();
                if(this.gradientEditor.classList.contains('hidden')) this.editGradientBtn.click();
            } else {
                this.setBorderType('solid');
                const { hex, alpha } = this._colorToHexAndAlpha(computedStyle.borderColor);
                this.inputs.colorPicker.value = hex;
                this.inputs.colorAlpha.value = alpha;
            }
            
            const radii = { TopLeft: parseInt(computedStyle.borderTopLeftRadius, 10), TopRight: parseInt(computedStyle.borderTopRightRadius, 10), BottomLeft: parseInt(computedStyle.borderBottomLeftRadius, 10), BottomRight: parseInt(computedStyle.borderBottomRightRadius, 10) };
            this.isRadiusLinked = Object.values(radii).every(val => val === Object.values(radii)[0]);
            Object.keys(radii).forEach(corner => { this.inputs.radius[corner].value = radii[corner] || ''; });
            this._updateRadiusLinkUI();
        }
        
        _updateRadiusLinkUI() {
             this.radiusLinkBtn.querySelector('svg').classList.toggle('text-indigo-500', this.isRadiusLinked);
             this.radiusLinkBtn.querySelector('svg').classList.toggle('text-gray-400', !this.isRadiusLinked);
        }

        _hexToRgba(hex, alpha) {
            const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }

        _colorToHexAndAlpha(colorString) {
            if (!colorString || colorString === 'none' || colorString === '') return { hex: '#000000', alpha: 0 };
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
                const state = { type: typeMatch[1], angle: 45, stops: [] };
                const contentMatch = bgImage.match(/\((.*)\)/);
                let content = contentMatch[1];
                const stops = content.split(/,(?![^\(]*\))/).map(s => s.trim());
                const angleMatch = stops[0].match(/([\d.]+)deg/);
                if (angleMatch) {
                    state.angle = parseFloat(angleMatch[0]);
                    stops.shift();
                }
                state.stops = stops.map(stopString => {
                    const parts = stopString.match(/(rgba?\(.+?\))\s+([\d.]+)%/);
                    return { color: parts[1], pos: parseFloat(parts[2]) };
                });
                return state;
            } catch (e) {
                console.error("Failed to parse border gradient:", e);
                return { type: 'linear', angle: 45, stops: [{ color: 'rgba(255,0,0,1)', pos: 0 }, { color: 'rgba(0,0,255,1)', pos: 100 }] };
            }
        }
    }
    
    const style = document.createElement('style');
    style.innerHTML = `.active-btn { background-color: #3b82f6; color: white; }`;
    document.head.appendChild(style);

    window.EditorTools.BorderControls = BorderControls;
})();