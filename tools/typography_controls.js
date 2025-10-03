/**
 * typography_controls.js
 * CORRECCIÓN: Solucionado el bug de lectura (parsing) de text-shadow.
 */
(function() {
    'use strict';
    window.EditorTools = window.EditorTools || {};

    class TypographyControls {
        constructor(options) {
            this.inspectorCore = options.inspectorCore;
            this.historyManager = options.historyManager;
            this.currentElement = null;
            this.inputs = {};
            this.shadows = [];
            this.maxShadows = 5;
        }

        init(container) {
            this.container = container;
            const html = `
                <div class="space-y-3 text-xs p-3 border-b">
                    <div class="flex items-center space-x-2">
                        <label for="typo-color" class="w-1/4">Color:</label>
                        <input type="color" id="typo-color" class="w-1/4 border-gray-300 rounded-md shadow-sm">
                        <label for="typo-size" class="w-1/4 text-right pr-2">Tamaño (px):</label>
                        <input type="number" id="typo-size" class="w-1/4 border-gray-300 rounded-md shadow-sm p-1 text-center" min="0">
                    </div>
                    <div class="flex items-center space-x-2">
                        <label for="typo-family" class="w-1/4">Fuente:</label>
                        <select id="typo-family" class="w-3/4 border-gray-300 rounded-md shadow-sm p-1"></select>
                    </div>
                    <div class="flex items-center justify-between">
                        <div id="typo-style-group" class="flex items-center space-x-1">
                            <button data-style="fontWeight" data-value="bold" class="px-2 py-1 border rounded font-bold">B</button>
                            <button data-style="fontStyle" data-value="italic" class="px-2 py-1 border rounded italic">I</button>
                            <button data-style="textDecorationLine" data-value="underline" class="px-2 py-1 border rounded underline">U</button>
                        </div>
                        <div id="typo-align-group" class="flex items-center space-x-1">
                            <button data-align="left" class="px-2 py-1 border rounded">L</button><button data-align="center" class="px-2 py-1 border rounded">C</button>
                            <button data-align="right" class="px-2 py-1 border rounded">R</button><button data-align="justify" class="px-2 py-1 border rounded">J</button>
                        </div>
                    </div>
                </div>

                <div class="p-3 border-b">
                    <details data-section="advanced-typography">
                        <summary class="text-xs font-semibold cursor-pointer">Tipografía Avanzada</summary>
                        <div class="mt-2 space-y-2">
                            <div class="grid grid-cols-3 gap-2">
                                <div><label class="block text-xs">Altura Línea</label><input type="number" data-prop="lineHeight" step="0.1" class="w-full p-1 border rounded mt-1" placeholder="normal"></div>
                                <div><label class="block text-xs">Esp. Letra (px)</label><input type="number" data-prop="letterSpacing" step="0.1" class="w-full p-1 border rounded mt-1" placeholder="normal"></div>
                                <div><label class="block text-xs">Esp. Palabra (px)</label><input type="number" data-prop="wordSpacing" step="0.1" class="w-full p-1 border rounded mt-1" placeholder="normal"></div>
                            </div>
                            <div>
                                <label class="block text-xs">Transformar</label>
                                <select data-prop="textTransform" class="w-full p-1 border rounded mt-1">
                                    <option value="none">None</option><option value="capitalize">Capitalize</option><option value="uppercase">Uppercase</option><option value="lowercase">Lowercase</option>
                                </select>
                            </div>
                        </div>
                    </details>
                </div>

                <div class="p-3 border-b">
                    <details data-section="text-decoration">
                        <summary class="text-xs font-semibold cursor-pointer">Decoración de Texto</summary>
                        <div class="mt-2 space-y-2">
                            <div><label class="block text-xs">Línea</label><select data-prop="textDecorationLine" class="w-full p-1 border rounded mt-1"><option value="none">None</option><option value="underline">Underline</option><option value="overline">Overline</option><option value="line-through">Line-through</option></select></div>
                            <div><label class="block text-xs">Estilo</label><select data-prop="textDecorationStyle" class="w-full p-1 border rounded mt-1"><option value="solid">Solid</option><option value="double">Double</option><option value="dotted">Dotted</option><option value="dashed">Dashed</option><option value="wavy">Wavy</option></select></div>
                            <div><label class="block text-xs">Grosor (px)</label><input type="number" data-prop="textDecorationThickness" class="w-full p-1 border rounded mt-1" placeholder="auto" min="0"></div>
                            <div class="flex items-center"><label class="text-xs mr-2">Color:</label><input type="color" data-prop="textDecorationColor" class="w-full h-7"></div>
                        </div>
                    </details>
                </div>

                <div class="p-3">
                    <details data-section="text-shadow">
                        <summary class="text-xs font-semibold cursor-pointer">Sombra de Texto</summary>
                        <div class="mt-2">
                            <button id="text-shadow-add-btn" class="bg-blue-100 text-blue-700 text-xs font-semibold py-1 px-2 rounded hover:bg-blue-200 mb-2">+ Añadir Sombra</button>
                            <div id="text-shadow-list" class="space-y-2"></div>
                        </div>
                    </details>
                </div>
            `;
            container.innerHTML = html;
            this._initBasicControls();
            this._initAdvancedControls();
            this._initDecorationControls();
            this._initTextShadowControls();
        }

        _initBasicControls() {
            this.inputs.color = this.container.querySelector('#typo-color');
            this.inputs.size = this.container.querySelector('#typo-size');
            this.inputs.family = this.container.querySelector('#typo-family');
            const popularGoogleFonts = [ "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", "Source Sans Pro", "Oswald", "Raleway", "Merriweather", "Noto Sans", "Playfair Display", "Nunito" ];
            const genericFonts = ["sans-serif", "serif", "monospace"];
            this.inputs.family.innerHTML = '';
            const addFontGroup = (label, fonts) => {
                const optgroup = document.createElement('optgroup');
                optgroup.label = label;
                fonts.forEach(font => {
                    const option = document.createElement('option');
                    option.value = font;
                    option.textContent = font;
                    option.style.fontFamily = font;
                    optgroup.appendChild(option);
                });
                this.inputs.family.appendChild(optgroup);
            };
            addFontGroup('Google Fonts Populares', popularGoogleFonts);
            addFontGroup('Genéricas', genericFonts);

            this.inputs.color.addEventListener('input', () => this.applyStyle('color', this.inputs.color.value));
            this.inputs.size.addEventListener('input', () => this.applyStyle('fontSize', `${this.inputs.size.value}px`));
            this.inputs.family.addEventListener('change', () => {
                const selectedFont = this.inputs.family.value;
                if (!genericFonts.includes(selectedFont) && !document.getElementById(`google-font-${selectedFont.replace(/\s/g, '-')}`)) {
                    const link = document.createElement('link');
                    link.id = `google-font-${selectedFont.replace(/\s/g, '-')}`;
                    link.rel = 'stylesheet';
                    link.href = `https://fonts.googleapis.com/css2?family=${selectedFont.replace(/\s/g, '+')}:wght@400;700&display=swap`;
                    document.head.appendChild(link);
                }
                this.applyStyle('fontFamily', `'${selectedFont}', sans-serif`);
            });

            this.container.querySelectorAll('#typo-style-group button').forEach(btn => {
                btn.addEventListener('click', () => {
                    const style = btn.dataset.style, value = btn.dataset.value, isActive = btn.classList.contains('active');
                    this.applyStyle(style, isActive ? (style === 'textDecorationLine' ? 'none' : 'normal') : value);
                    this.update();
                });
            });
            this.container.querySelectorAll('#typo-align-group button').forEach(btn => {
                btn.addEventListener('click', () => { this.applyStyle('textAlign', btn.dataset.align); this.update(); });
            });
        }
        
        _initAdvancedControls() {
            const container = this.container.querySelector('[data-section="advanced-typography"]');
            ['lineHeight', 'letterSpacing', 'wordSpacing'].forEach(prop => {
                const input = container.querySelector(`[data-prop="${prop}"]`);
                this.inputs[prop] = input;
                input.addEventListener('input', () => {
                    let value = input.value;
                    if (value !== '' && (prop === 'letterSpacing' || prop === 'wordSpacing')) value += 'px';
                    this.applyStyle(prop, value);
                });
            });
            const textTransformInput = container.querySelector(`[data-prop="textTransform"]`);
            this.inputs.textTransform = textTransformInput;
            textTransformInput.addEventListener('change', () => this.applyStyle('textTransform', textTransformInput.value));
        }

        _initDecorationControls() {
            const container = this.container.querySelector('[data-section="text-decoration"]');
            ['textDecorationLine', 'textDecorationStyle', 'textDecorationColor'].forEach(prop => {
                const input = container.querySelector(`[data-prop="${prop}"]`);
                this.inputs[prop] = input;
                input.addEventListener('input', () => this.applyStyle(prop, input.value));
            });
            const thicknessInput = container.querySelector(`[data-prop="textDecorationThickness"]`);
            this.inputs.textDecorationThickness = thicknessInput;
            thicknessInput.addEventListener('input', () => {
                this.applyStyle('textDecorationThickness', thicknessInput.value ? `${thicknessInput.value}px` : '');
            });
        }

        _initTextShadowControls() {
            const container = this.container.querySelector('[data-section="text-shadow"]');
            this.addShadowButton = container.querySelector('#text-shadow-add-btn');
            this.shadowListContainer = container.querySelector('#text-shadow-list');
            this.addShadowButton.addEventListener('click', () => this.addShadow());
        }

        addShadow() {
            if (this.shadows.length < this.maxShadows) {
                this.shadows.push({ offsetX: 1, offsetY: 1, blur: 2, color: 'rgba(0,0,0,0.5)' });
                this._renderTextShadows();
                this._applyAllTextShadows();
            }
        }

        applyStyle(property, value) {
            if (!this.currentElement) return;
            this.currentElement.style[property] = (value === 'auto' || value === 'normal' || value === '') ? '' : value;
            this.historyManager.saveState();
        }

        // --- ✅ FUNCIÓN `update` CON LA CORRECCIÓN PARA `textShadow` ---
        update(element) {
            if (element) this.currentElement = element;
            if (!this.currentElement) return;
            const computedStyle = window.getComputedStyle(this.currentElement);

            // Basic
            this.inputs.color.value = this.colorToHexAndAlpha(computedStyle.color).hex;
            this.inputs.size.value = parseInt(computedStyle.fontSize, 10) || 16;
            this.inputs.family.value = computedStyle.fontFamily.split(',')[0].replace(/"/g, '').trim();
            this.container.querySelectorAll('#typo-style-group button').forEach(btn => {
                const style = btn.dataset.style;
                let isActive = false;
                if (style === 'fontWeight') isActive = (parseInt(computedStyle.fontWeight) >= 700);
                else if (style === 'fontStyle') isActive = (computedStyle.fontStyle === 'italic');
                else if (style === 'textDecorationLine') isActive = computedStyle.textDecorationLine.includes('underline');
                btn.classList.toggle('active', isActive);
            });
            this.container.querySelectorAll('#typo-align-group button').forEach(btn => {
                btn.classList.toggle('active', computedStyle.textAlign === btn.dataset.align);
            });

            // Advanced
            const lineHeightValue = computedStyle.lineHeight;
            this.inputs.lineHeight.value = (lineHeightValue === 'normal') ? '' : (parseFloat(lineHeightValue) / parseFloat(computedStyle.fontSize)).toFixed(2);
            ['letterSpacing', 'wordSpacing'].forEach(prop => {
                const val = computedStyle[prop];
                this.inputs[prop].value = (val === 'normal' || val === '0px') ? '' : parseFloat(val);
            });
            this.inputs.textTransform.value = computedStyle.textTransform;

            // Decoration
            this.inputs.textDecorationLine.value = computedStyle.textDecorationLine;
            this.inputs.textDecorationStyle.value = computedStyle.textDecorationStyle;
            const thickness = computedStyle.textDecorationThickness;
            this.inputs.textDecorationThickness.value = (thickness === 'auto' || thickness === 'initial' || thickness === '0px') ? '' : parseFloat(thickness);
            this.inputs.textDecorationColor.value = this.colorToHexAndAlpha(computedStyle.textDecorationColor).hex;

            // --- INICIO DE LA CORRECCIÓN ---
            // Text Shadow
            this.shadows = [];
            const textShadow = computedStyle.textShadow;
            if (textShadow && textShadow !== 'none') {
                const allShadows = textShadow.split(/,(?![^\(]*\))/);
                this.shadows = allShadows.map(shadowString => {
                    const s = shadowString.trim();
                    const colorRegex = /(rgba?\(.+?\)|hsla?\(.+?\)|#[\da-f]{3,8}|\b[a-zA-Z]+\b)/;
                    const colorMatch = s.match(colorRegex);
                    let color = 'rgba(0,0,0,1)';
                    let valuesString = s;

                    if (colorMatch) {
                        color = colorMatch[0];
                        valuesString = s.replace(color, '').trim();
                    }
                    const values = valuesString.split(/\s+/).map(v => parseFloat(v));
                    return { offsetX: values[0] || 0, offsetY: values[1] || 0, blur: values[2] || 0, color: color };
                });
            }
            this._renderTextShadows();
            // --- FIN DE LA CORRECCIÓN ---
        }

        // --- Métodos de Ayuda (sin cambios) ---
        _applyAllTextShadows() {
            if (!this.currentElement) return;
            const shadowStrings = this.shadows.map(s => `${s.offsetX}px ${s.offsetY}px ${s.blur}px ${s.color}`);
            this.currentElement.style.textShadow = shadowStrings.length > 0 ? shadowStrings.join(', ') : 'none';
            this.historyManager.saveState();
        }
        _renderTextShadows() {
            this.shadowListContainer.innerHTML = '';
            this.shadows.forEach((shadow, index) => {
                this.shadowListContainer.appendChild(this._createSingleShadowUI(shadow, index));
            });
            this.addShadowButton.disabled = this.shadows.length >= this.maxShadows;
        }
        _createSingleShadowUI(shadow, index) {
            const wrapper = document.createElement('div');
            wrapper.className = 'p-2 border rounded bg-gray-50 relative text-xs';
            const { hex, alpha } = this.colorToHexAndAlpha(shadow.color);
            wrapper.innerHTML = `
                <button class="absolute top-0 right-1 text-gray-400 hover:text-red-500 font-bold" data-remove-index="${index}">&times;</button>
                <div class="grid grid-cols-3 gap-2">
                    <div><label class="block">X</label><input type="number" data-prop="offsetX" value="${shadow.offsetX}" class="w-full p-1 border rounded"></div>
                    <div><label class="block">Y</label><input type="number" data-prop="offsetY" value="${shadow.offsetY}" class="w-full p-1 border rounded"></div>
                    <div><label class="block">Blur</label><input type="number" data-prop="blur" value="${shadow.blur}" min="0" class="w-full p-1 border rounded"></div>
                </div>
                <div class="flex items-center mt-2">
                    <label class="mr-2">Color:</label>
                    <input type="color" data-prop="color-picker" value="${hex}" class="w-6 h-6 p-0 border-none">
                    <input type="range" data-prop="alpha-slider" min="0" max="1" step="0.01" value="${alpha}" class="w-full mx-2">
                </div>`;
            const updateShadowColor = () => {
                shadow.color = this.hexToRgba(wrapper.querySelector('[data-prop="color-picker"]').value, wrapper.querySelector('[data-prop="alpha-slider"]').value);
                this._applyAllTextShadows();
            };
            ['offsetX', 'offsetY', 'blur'].forEach(prop => {
                wrapper.querySelector(`[data-prop="${prop}"]`).addEventListener('input', e => {
                    shadow[prop] = parseFloat(e.target.value) || 0;
                    this._applyAllTextShadows();
                });
            });
            wrapper.querySelector('[data-prop="color-picker"]').addEventListener('input', updateShadowColor);
            wrapper.querySelector('[data-prop="alpha-slider"]').addEventListener('input', updateShadowColor);
            wrapper.querySelector('[data-remove-index]').addEventListener('click', () => {
                this.shadows.splice(index, 1);
                this._renderTextShadows();
                this._applyAllTextShadows();
            });
            return wrapper;
        }
        colorToHexAndAlpha(colorString) {
            if (!colorString || colorString === 'none') return { hex: '#000000', alpha: 0 };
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
        hexToRgba(hex, alpha) {
            const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
    }

    window.EditorTools.TypographyControls = TypographyControls;
})();