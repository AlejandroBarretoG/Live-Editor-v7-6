/**
 * pattern_controls.js
 * Gestiona los controles para aplicar patrones de fondo (texturas) a los elementos.
 * MEJORA: Añadida la lógica para leer y actualizar los controles a partir de un elemento existente.
 */
(function() {
    'use strict';
    window.EditorTools = window.EditorTools || {};

    const PATTERNS = {
        'none': { name: 'Ninguno' },
        'lines-diagonal': { name: 'Líneas Diagonales', svg: (color) => `<path d="M-1,1 l2,-2 M0,4 l4,-4 M3,5 l2,-2" stroke="${color}" stroke-width="1"/>` },
        'dots': { name: 'Puntos', svg: (color) => `<circle cx="5" cy="5" r="1" fill="${color}"/>` },
        'checkers': { name: 'Cuadrícula', svg: (color) => `<path d="M0,5 h10 M5,0 v10" stroke="${color}" stroke-width="1"/>` },
        'zigzag': { name: 'ZigZag', svg: (color) => `<path d="M0,2.5 l2.5,-2.5 l2.5,2.5 l2.5,-2.5 l2.5,2.5" stroke="${color}" stroke-width="1" fill="none"/>` },
        'triangles': { name: 'Triángulos', svg: (color) => `<path d="M0,0 l5,10 l-10,0 z M10,0 l-5,10 l10,0 z" fill="${color}"/>` },
    };

    class PatternControls {
        constructor(options) {
            this.inspectorCore = options.inspectorCore;
            this.historyManager = options.historyManager;
            this.currentElement = null;
            this.state = this.getDefaults();
        }

        getDefaults() {
            return { patternName: 'none', scale: 10, rotation: 0, patternColor: 'rgba(0,0,0,0.1)', bgColor: 'rgba(255,255,255,1)' };
        }

        init(container) {
            this.container = container;
            let patternButtonsHTML = Object.keys(PATTERNS).map(key => 
                `<button data-pattern="${key}" title="${PATTERNS[key].name}" class="h-10 border-2 border-transparent rounded-md bg-gray-100"></button>`
            ).join('');

            const html = `
                <div class="space-y-3 text-xs">
                    <div class="grid grid-cols-5 gap-1" id="pattern-grid">${patternButtonsHTML}</div>
                    <div id="pattern-settings" class="space-y-2 border-t pt-2 mt-2">
                        <div>
                            <label>Color Fondo:</label>
                            <div class="flex items-center space-x-2">
                                <input type="color" data-prop="bgColorPicker" class="w-8 h-7 p-0 border-none">
                                <input type="range" data-prop="bgAlpha" min="0" max="1" step="0.01">
                            </div>
                        </div>
                        <div>
                            <label>Color Patrón:</label>
                            <div class="flex items-center space-x-2">
                                <input type="color" data-prop="patternColorPicker" class="w-8 h-7 p-0 border-none">
                                <input type="range" data-prop="patternAlpha" min="0" max="1" step="0.01">
                            </div>
                        </div>
                        <div><label>Escala:</label><input type="range" data-prop="scale" min="5" max="100" class="w-full"></div>
                        <div><label>Rotación:</label><input type="range" data-prop="rotation" min="0" max="359" class="w-full"></div>
                    </div>
                </div>`;
            container.innerHTML = html;

            this._initButtons();
            this._initControls();
        }

        _initButtons() {
            this.container.querySelectorAll('#pattern-grid button').forEach(btn => {
                const key = btn.dataset.pattern;
                if (key === 'none') {
                    btn.innerHTML = `<svg class="w-full h-full text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"></path></svg>`;
                } else {
                    btn.style.backgroundImage = `url("data:image/svg+xml,${this._generateSvgPattern(key, 10, 0, 'rgba(0,0,0,0.2)')}")`;
                }
                btn.addEventListener('click', () => { this.state.patternName = key; this.applyPattern(); });
            });
        }
        
        _initControls() {
            this.inputs = {
                bgColorPicker: this.container.querySelector('[data-prop="bgColorPicker"]'),
                bgAlpha: this.container.querySelector('[data-prop="bgAlpha"]'),
                patternColorPicker: this.container.querySelector('[data-prop="patternColorPicker"]'),
                patternAlpha: this.container.querySelector('[data-prop="patternAlpha"]'),
                scale: this.container.querySelector('[data-prop="scale"]'),
                rotation: this.container.querySelector('[data-prop="rotation"]'),
            };

            const updateBgColor = () => {
                const {r, g, b} = this._hexToRgb(this.inputs.bgColorPicker.value);
                this.state.bgColor = `rgba(${r},${g},${b},${this.inputs.bgAlpha.value})`;
                this.applyPattern();
            };

            const updatePatternColor = () => {
                const {r, g, b} = this._hexToRgb(this.inputs.patternColorPicker.value);
                this.state.patternColor = `rgba(${r},${g},${b},${this.inputs.patternAlpha.value})`;
                this.applyPattern();
            };

            this.inputs.bgColorPicker.addEventListener('input', updateBgColor);
            this.inputs.bgAlpha.addEventListener('input', updateBgColor);
            this.inputs.patternColorPicker.addEventListener('input', updatePatternColor);
            this.inputs.patternAlpha.addEventListener('input', updatePatternColor);
            this.inputs.scale.addEventListener('input', (e) => { this.state.scale = parseFloat(e.target.value); this.applyPattern(); });
            this.inputs.rotation.addEventListener('input', (e) => { this.state.rotation = parseFloat(e.target.value); this.applyPattern(); });
        }
        
        _generateSvgPattern(patternKey, scale, rotation, color) {
            const patternData = PATTERNS[patternKey];
            if (!patternData || !patternData.svg) return '';
            const svgContent = patternData.svg(color);
            const center = scale / 2;
            return encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${scale}" height="${scale}"><defs><pattern id="pattern-${patternKey}" width="${scale}" height="${scale}" patternTransform="rotate(${rotation} ${center} ${center})">${svgContent}</pattern></defs><rect width="100%" height="100%" fill="url(#pattern-${patternKey})"/></svg>`);
        }

        applyPattern() {
            if (!this.currentElement) return;
            const { patternName, scale, rotation, patternColor, bgColor } = this.state;
            this.currentElement.style.backgroundColor = bgColor;
            if (patternName === 'none') {
                this.currentElement.style.backgroundImage = 'none';
            } else {
                const svgUrl = `url("data:image/svg+xml,${this._generateSvgPattern(patternName, scale, rotation, patternColor)}")`;
                this.currentElement.style.backgroundImage = svgUrl;
            }
            this.updateUI();
            this.historyManager.saveState();
        }

        updateUI() {
            this.container.querySelectorAll('#pattern-grid button').forEach(btn => {
                btn.classList.toggle('border-indigo-500', btn.dataset.pattern === this.state.patternName);
            });
            const { hex: bgHex, alpha: bgAlpha } = this._colorToHexAndAlpha(this.state.bgColor);
            this.inputs.bgColorPicker.value = bgHex;
            this.inputs.bgAlpha.value = bgAlpha;
            const { hex: phex, alpha: pAlpha } = this._colorToHexAndAlpha(this.state.patternColor);
            this.inputs.patternColorPicker.value = phex;
            this.inputs.patternAlpha.value = pAlpha;
            this.inputs.scale.value = this.state.scale;
            this.inputs.rotation.value = this.state.rotation;
        }
        
        // --- ✅ FUNCIÓN `update` CORREGIDA ---
        update(element) {
            this.currentElement = element;
            const computedStyle = window.getComputedStyle(element);
            const bgImage = computedStyle.backgroundImage;

            if (bgImage && bgImage.startsWith('url("data:image/svg+xml,')) {
                try {
                    const svgString = decodeURIComponent(bgImage.slice(26, -2));

                    const nameMatch = svgString.match(/<pattern id="pattern-([^"]+)"/);
                    const scaleMatch = svgString.match(/<pattern id="[^"]+" width="([^"]+)"/);
                    const rotationMatch = svgString.match(/patternTransform="rotate\(([^ ]+)/);
                    const colorMatch = svgString.match(/(?:stroke|fill)="([^"]+)"/);
                    
                    this.state = {
                        patternName: nameMatch ? nameMatch[1] : 'none',
                        scale: scaleMatch ? parseFloat(scaleMatch[1]) : 10,
                        rotation: rotationMatch ? parseFloat(rotationMatch[1]) : 0,
                        patternColor: colorMatch ? colorMatch[1] : 'rgba(0,0,0,0.1)',
                        bgColor: computedStyle.backgroundColor,
                    };

                } catch (e) {
                    console.error("Fallo al analizar el patrón SVG:", e);
                    this.state = this.getDefaults();
                    this.state.bgColor = computedStyle.backgroundColor;
                }
            } else {
                this.state = this.getDefaults();
                this.state.bgColor = computedStyle.backgroundColor;
            }
            
            this.updateUI();
        }

        // --- Métodos de Ayuda ---
        _hexToRgb(hex) {
            const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
            return {r, g, b};
        }
        _colorToHexAndAlpha(colorString) {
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
    }

    window.EditorTools.PatternControls = PatternControls;
})();