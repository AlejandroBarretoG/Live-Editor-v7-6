/**
 * positioning_controls.js
 * Gestiona los controles para el posicionamiento y la visualización de un elemento.
 * MEJORA: Se reemplazan los inputs de texto por controles combinados de número + unidad.
 */
(function() {
    'use strict';
    window.EditorTools = window.EditorTools || {};

    class PositioningControls {
        constructor(options) {
            this.inspectorCore = options.inspectorCore;
            this.historyManager = options.historyManager;
            this.currentElement = null;
            this.controls = {}; // Usaremos un objeto para agrupar los controles
        }

        init(container) {
            this.container = container;
            const units = ['px', '%', 'em', 'rem', 'vw', 'vh'];
            const unitOptions = units.map(u => `<option value="${u}">${u}</option>`).join('');

            const createCoordControl = (propName) => `
                <div class="flex items-center space-x-1">
                    <label class="w-1/4">${propName}:</label>
                    <input type="number" data-prop="${propName.toLowerCase()}" class="w-1/2 p-1 border rounded" placeholder="auto">
                    <select data-unit="${propName.toLowerCase()}" class="w-1/4 p-1 border rounded bg-gray-50">${unitOptions}</select>
                </div>
            `;

            const html = `
                <div class="space-y-3 text-xs">
                    <div class="flex items-center space-x-2 mb-2">
                        <label for="pos-position" class="w-1/3">Position:</label>
                        <select id="pos-position" data-prop="position" class="w-2/3 p-1 border rounded">
                            <option value="static">Static</option><option value="relative">Relative</option>
                            <option value="absolute">Absolute</option><option value="fixed">Fixed</option>
                            <option value="sticky">Sticky</option>
                        </select>
                    </div>
                    <div id="pos-coords-container" class="space-y-2 border-t pt-2 mt-2 hidden">
                        ${createCoordControl('Top')}
                        ${createCoordControl('Bottom')}
                        ${createCoordControl('Left')}
                        ${createCoordControl('Right')}
                        <div class="flex items-center space-x-1">
                            <label class="w-1/4">Z-Index:</label>
                            <input type="number" data-prop="zIndex" class="w-3/4 p-1 border rounded" placeholder="auto">
                        </div>
                    </div>
                </div>
            `;
            container.innerHTML = html;

            this.coordsContainer = container.querySelector('#pos-coords-container');
            this.controls.position = container.querySelector('[data-prop="position"]');
            this.controls.position.addEventListener('change', (e) => {
                this.applyStyle('position', e.target.value);
                this.toggleCoordsUI(e.target.value);
            });

            ['top', 'bottom', 'left', 'right', 'zIndex'].forEach(prop => {
                const valueInput = container.querySelector(`[data-prop="${prop}"]`);
                const unitSelect = container.querySelector(`[data-unit="${prop}"]`);
                this.controls[prop] = { value: valueInput, unit: unitSelect };

                const handleChange = () => {
                    const val = valueInput.value;
                    if (val === '') {
                        this.applyStyle(prop, '');
                        return;
                    }
                    const unit = unitSelect ? unitSelect.value : '';
                    this.applyStyle(prop, `${val}${unit}`);
                };

                valueInput.addEventListener('input', handleChange);
                if (unitSelect) unitSelect.addEventListener('change', handleChange);
            });
        }

        toggleCoordsUI(positionValue) {
            this.coordsContainer.classList.toggle('hidden', !['relative', 'absolute', 'fixed', 'sticky'].includes(positionValue));
        }

        applyStyle(property, value) {
            if (!this.currentElement) return;
            this.currentElement.style[property] = value.trim();
            this.historyManager.saveState();
        }

        update(element) {
            this.currentElement = element;
            const style = window.getComputedStyle(element);
            const position = style.position;
            
            this.controls.position.value = position;
            this.toggleCoordsUI(position);

            ['top', 'bottom', 'left', 'right', 'zIndex'].forEach(prop => {
                const valueWithUnit = element.style[prop] || '';
                const match = valueWithUnit.match(/(-?[\d.]+)(\D*)/); // Regex para separar número y unidad
                
                const valueInput = this.controls[prop].value;
                const unitSelect = this.controls[prop].unit;

                if (match) {
                    valueInput.value = parseFloat(match[1]);
                    if (unitSelect) unitSelect.value = match[2] || 'px';
                } else {
                    valueInput.value = '';
                    if (unitSelect) unitSelect.value = 'px';
                }
            });
        }
    }

    window.EditorTools.PositioningControls = PositioningControls;
})();