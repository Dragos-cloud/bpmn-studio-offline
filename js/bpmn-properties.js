/**
 * BPMN Properties Module
 * Handles property panel for viewing and editing element properties
 * 
 * Copyright © 2026 ORAND Advisors
 */

window.BPMNProperties = {
    currentElement: null,
    modeling: null,

    /**
     * Initialize properties panel
     */
    init() {
        if (!window.BPMNStudio.modeler) {
            console.error('[Properties] Modeler not initialized');
            return;
        }

        this.modeling = window.BPMNStudio.modeler.get('modeling');
        const eventBus = window.BPMNStudio.modeler.get('eventBus');

        // Listen for element selection
        eventBus.on('selection.changed', (event) => {
            this.handleSelectionChange(event);
        });

        // Setup input change handlers
        this.setupInputHandlers();
    },

    /**
     * Handle selection change events
     */
    handleSelectionChange(event) {
        const selection = event.newSelection || [];
        
        if (selection.length === 1) {
            // Single element selected
            this.currentElement = selection[0];
            this.updatePropertiesPanel(this.currentElement);
        } else if (selection.length === 0) {
            // Nothing selected - show process properties
            this.showProcessProperties();
        } else {
            // Multiple elements selected
            this.showMultipleSelectionMessage(selection.length);
        }
    },

    /**
     * Update properties panel with element data
     */
    updatePropertiesPanel(element) {
        const panel = document.getElementById('properties-panel');
        if (!panel) return;

        // Show panel
        panel.classList.remove('hidden');

        // Get element properties
        const businessObject = element.businessObject;
        const type = this.getElementTypeName(element.type);
        const id = businessObject.id || '';
        const name = businessObject.name || '';
        const documentation = this.getDocumentation(businessObject);

        // Update UI
        document.getElementById('prop-type').value = type;
        document.getElementById('prop-id').value = id;
        document.getElementById('prop-name').value = name;
        document.getElementById('prop-documentation').value = documentation;

        // Update header
        document.getElementById('prop-element-type').textContent = type;

        // Show color control (visible for all elements)
        const colorControl = document.getElementById('color-control');
        if (colorControl) {
            colorControl.style.display = 'flex';
            colorControl.style.flexDirection = 'column';
            this.updateColorSwatches(element);
        }

        // Show gateway-specific properties if applicable
        this.updateGatewayProperties(element);
    },

    /**
     * Show process properties when nothing selected
     */
    showProcessProperties() {
        const panel = document.getElementById('properties-panel');
        if (!panel) return;

        panel.classList.remove('hidden');

        // Get process from modeler
        const definitions = window.BPMNStudio.modeler.getDefinitions();
        const process = definitions.rootElements.find(el => el.$type === 'bpmn:Process');

        if (process) {
            document.getElementById('prop-type').value = 'Process';
            document.getElementById('prop-id').value = process.id || '';
            document.getElementById('prop-name').value = process.name || '';
            document.getElementById('prop-documentation').value = this.getDocumentation(process);
            document.getElementById('prop-element-type').textContent = 'Process';
        }

        this.currentElement = null;
        this.hideGatewayProperties();
    },

    /**
     * Show message for multiple selection
     */
    showMultipleSelectionMessage(count) {
        const panel = document.getElementById('properties-panel');
        if (!panel) return;

        panel.classList.remove('hidden');

        document.getElementById('prop-type').value = 'Multiple Elements';
        document.getElementById('prop-id').value = `${count} elements selected`;
        document.getElementById('prop-name').value = '';
        document.getElementById('prop-documentation').value = '';
        document.getElementById('prop-element-type').textContent = 'Multiple Selection';

        this.currentElement = null;
        this.hideGatewayProperties();
    },

    /**
     * Update gateway-specific properties
     */
    updateGatewayProperties(element) {
        const gatewaySection = document.getElementById('gateway-properties');
        if (!gatewaySection) return;

        const isGateway = element.type && (
            element.type.includes('Gateway') || 
            element.type === 'bpmn:ExclusiveGateway' ||
            element.type === 'bpmn:ParallelGateway' ||
            element.type === 'bpmn:InclusiveGateway' ||
            element.type === 'bpmn:EventBasedGateway' ||
            element.type === 'bpmn:ComplexGateway'
        );

        if (isGateway) {
            gatewaySection.classList.remove('hidden');

            const businessObject = element.businessObject;
            const defaultFlow = businessObject.default;

            // Show default flow if exists
            if (defaultFlow) {
                document.getElementById('prop-default-flow').value = defaultFlow.id || defaultFlow;
            } else {
                document.getElementById('prop-default-flow').value = 'None';
            }

            // Show gateway direction
            const direction = this.getGatewayDirection(element);
            document.getElementById('prop-gateway-direction').value = direction;

        } else {
            this.hideGatewayProperties();
        }
    },

    /**
     * Hide gateway properties section
     */
    hideGatewayProperties() {
        const section = document.getElementById('gateway-properties');
        if (section) section.classList.add('hidden');
    },

    /**
     * Get gateway direction (converging, diverging, mixed)
     */
    getGatewayDirection(element) {
        const incoming = element.incoming ? element.incoming.length : 0;
        const outgoing = element.outgoing ? element.outgoing.length : 0;

        if (incoming > 1 && outgoing > 1) return 'Mixed (Converging & Diverging)';
        if (incoming > 1) return 'Converging (Join/Merge)';
        if (outgoing > 1) return 'Diverging (Split/Fork)';
        return 'Pass-through';
    },

    /**

     * Get element type display name
     */
    getElementTypeName(type) {
        const typeMap = {
            'bpmn:StartEvent': 'Start Event',
            'bpmn:EndEvent': 'End Event',
            'bpmn:IntermediateCatchEvent': 'Intermediate Catch Event',
            'bpmn:IntermediateThrowEvent': 'Intermediate Throw Event',
            'bpmn:Task': 'Task',
            'bpmn:UserTask': 'User Task',
            'bpmn:ServiceTask': 'Service Task',
            'bpmn:ManualTask': 'Manual Task',
            'bpmn:ScriptTask': 'Script Task',
            'bpmn:BusinessRuleTask': 'Business Rule Task',
            'bpmn:SendTask': 'Send Task',
            'bpmn:ReceiveTask': 'Receive Task',
            'bpmn:ParallelGateway': 'Parallel Gateway (AND)',
            'bpmn:ExclusiveGateway': 'Exclusive Gateway (XOR)',
            'bpmn:InclusiveGateway': 'Inclusive Gateway (OR)',
            'bpmn:EventBasedGateway': 'Event-Based Gateway',
            'bpmn:ComplexGateway': 'Complex Gateway',
            'bpmn:SubProcess': 'Sub-Process',
            'bpmn:CallActivity': 'Call Activity',
            'bpmn:SequenceFlow': 'Sequence Flow',
            'bpmn:DataObjectReference': 'Data Object',
            'bpmn:DataStoreReference': 'Data Store',
            'bpmn:Participant': 'Pool',
            'bpmn:Lane': 'Lane',
            'bpmn:TextAnnotation': 'Text Annotation',
            'bpmn:Group': 'Group'
        };

        return typeMap[type] || type.replace('bpmn:', '');
    },

    /**
     * Get documentation from business object
     */
    getDocumentation(businessObject) {
        if (!businessObject || !businessObject.documentation) return '';
        
        if (Array.isArray(businessObject.documentation) && businessObject.documentation.length > 0) {
            return businessObject.documentation[0].text || '';
        }
        
        return '';
    },

    /**
     * Setup input change handlers
     */
    setupInputHandlers() {
        // ID input
        const idInput = document.getElementById('prop-id');
        if (idInput) {
            idInput.addEventListener('change', () => {
                if (this.currentElement && this.modeling) {
                    this.modeling.updateProperties(this.currentElement, {
                        id: idInput.value
                    });
                }
            });
        }

        // Name input
        const nameInput = document.getElementById('prop-name');
        if (nameInput) {
            nameInput.addEventListener('change', () => {
                if (this.currentElement && this.modeling) {
                    this.modeling.updateProperties(this.currentElement, {
                        name: nameInput.value
                    });
                }
            });
        }

        // Documentation input
        const docInput = document.getElementById('prop-documentation');
        if (docInput) {
            docInput.addEventListener('change', () => {
                if (this.currentElement && this.modeling) {
                    const documentation = docInput.value;
                    
                    // Create documentation object
                    const moddle = window.BPMNStudio.modeler.get('moddle');
                    const documentationElement = moddle.create('bpmn:Documentation', {
                        text: documentation
                    });

                    this.modeling.updateProperties(this.currentElement, {
                        documentation: [documentationElement]
                    });
                }
            });
        }
    },

    /**
     * Update color swatches to show current element color
     */
    updateColorSwatches(element) {
        if (!element) return;
        
        const di = element.di;
        const currentStroke = di && di.stroke;
        
        document.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.classList.remove('active');
            const swatchColor = swatch.getAttribute('data-color');
            if ((!currentStroke && swatchColor === 'none') || 
                (currentStroke && currentStroke.toLowerCase() === swatchColor)) {
                swatch.classList.add('active');
            }
        });
    },

    /**
     * Set border color for selected element
     */
    setElementColor(color) {
        if (!this.currentElement || !this.modeling) return;
        
        if (color && color !== 'none') {
            this.modeling.setColor(this.currentElement, { stroke: color });
        } else {
            this.modeling.setColor(this.currentElement, { stroke: null });
        }
        
        this.updateColorSwatches(this.currentElement);
        window.BPMNStudio.ui.showToast('Border color updated');
    }
};

// Export color function for inline onclick handlers
window.setElementColor = function(color) {
    window.BPMNProperties.setElementColor(color);
};
