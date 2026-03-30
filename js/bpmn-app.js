/**
 * BPMN Studio - Main Application Module
 * Initializes modeler, simulator, and coordinates all modules
 * 
 * Copyright © 2026 ORAND Advisors
 */

window.BPMNStudio = {
    modeler: null,
    simulator: null,

    /**
     * Initialize the application
     */
    init() {
        // Check if BpmnJS is loaded
        if (typeof BpmnJS === 'undefined') {
            console.error('[App] BpmnJS library not loaded!');
            this.ui.showToast('Error: BPMN library not loaded. Please check your setup.', true);
            return;
        }

        // Custom translations for task names
        const customTranslate = function(template, replacements) {
            // Define your custom task names here
            const translations = {
                'Service Task': 'Prod Line Task',
                'User Task': 'Operator Task',
                'Manual Task': 'Manual Work Task',
                'Script Task': 'System Task',
                'Business Rule Task': 'Rules Task',
                // Add more custom names here as needed
            };
            
            // Return custom translation if exists, otherwise return original
            const translated = translations[template] || template;
            
            // Handle replacements if provided (bpmn-js sometimes uses {0}, {1} placeholders)
            if (replacements) {
                return translated.replace(/{([0-9]+)}/g, function(match, index) {
                    return replacements[index];
                });
            }
            
            return translated;
        };

        // Create custom translation module
        const customTranslateModule = {
            translate: ['value', customTranslate]
        };

        // Initialize BPMN modeler with custom translations
        this.modeler = new BpmnJS({
            container: '#canvas',
            keyboard: {
                bindTo: window
            },
            additionalModules: [
                customTranslateModule
            ]
        });

        // Apply hidden elements via CSS
        this.applyHiddenElements();

        // Initialize custom token simulator
        if (typeof TokenSimulator !== 'undefined') {
            this.simulator = new TokenSimulator(this.modeler);
        }

        // Initialize UI
        this.ui.init();

        // Initialize properties panel
        if (typeof window.BPMNProperties !== 'undefined') {
            window.BPMNProperties.init();
        }

        // Load default diagram
        this.openDiagram(window.BPMNData.defaultDiagram);
    },

    /**
     * Apply hidden elements via CSS
     * Simple configuration-based approach to hide unwanted palette and context menu items
     */
    applyHiddenElements() {
        // --- Configuration for Hidden Elements ---
        const hiddenElements = [
            'create.call-activity',
            'create.complex-gateway',
            'create.event-based-gateway',
            'create.transaction',
            'create.event-expanded-subprocess',
            'create.receive-task',
			'create.inclusive-gateway',
			'create.send-task',
			'create.rule-task',
			'create.manual-task',
			'create.timer-start',
			'create.message-start',
			'create.conditional-start',
			'create.signal-start',
			'create.message-intermediate-catch',
			'create.message-intermediate-throw'
            // <--- ADD NEW ITEMS HERE
        ];

        // Map palette IDs to their context menu equivalents
        const replaceMap = {
                'create.call-activity': 'replace-with-call-activity',
                'create.complex-gateway': 'replace-with-complex-gateway',
                'create.event-based-gateway': 'replace-with-event-based-gateway',
                'create.transaction': 'replace-with-transaction',
                'create.event-expanded-subprocess': 'replace-with-expanded-subprocess',
                'create.receive-task': 'replace-with-receive-task',
				'create.inclusive-gateway': 'replace-with-inclusive-gateway',
				'create.send-task': 'replace-with-send-task',
				'create.rule-task': 'replace-with-rule-task',
				'create.manual-task': 'replace-with-manual-task',
				'create.timer-start': 'replace-with-timer-start',
				'create.message-start': 'replace-with-message-start',
				'create.conditional-start': 'replace-with-conditional-start',
				'create.signal-start': 'replace-with-signal-start',
				'create.message-intermediate-catch': 'replace-with-message-intermediate-catch',
				'create.message-intermediate-throw': 'replace-with-message-intermediate-throw'
            // <--- ADD MAPPINGS HERE
        };

        // Generate CSS to hide elements
        const style = document.createElement('style');
        let css = '';

        hiddenElements.forEach(elementId => {
            // Hide from palette (left sidebar)
            css += `[data-action="${elementId}"] { display: none !important; }\n`;
            
            // Hide from context menu (replace menu)
            const replaceId = replaceMap[elementId];
            if (replaceId) {
                css += `[data-id="${replaceId}"] { display: none !important; }\n`;
            }
        });

        style.textContent = css;
        document.head.appendChild(style);
    },

    /**
     * Initialize breadcrumb navigation system
     * Tracks navigation through nested subprocesses
     */
    initBreadcrumbs() {
        if (!this.modeler) {
            return;
        }

        // Navigation stack to track drill-down path
        this.navigationStack = [];
        
        const eventBus = this.modeler.get('eventBus');
        const canvas = this.modeler.get('canvas');
        
        // Listen for root element changes (drilling down/up)
        eventBus.on('root.set', (event) => {
            this.updateBreadcrumbs(event.element);
        });
    },

    /**
     * Update breadcrumb display based on current root element
     */
    updateBreadcrumbs(rootElement) {
        const breadcrumbNav = document.getElementById('breadcrumb-nav');
        const breadcrumbPath = document.getElementById('breadcrumb-path');
        
        if (!breadcrumbNav || !breadcrumbPath) {
            return;
        }

        // Get the current root and build path
        const elementRegistry = this.modeler.get('elementRegistry');
        const path = this.buildNavigationPath(rootElement, elementRegistry);
        
        // If we're at the top level (main process), hide breadcrumbs
        if (path.length <= 1) {
            breadcrumbNav.classList.add('hidden');
            return;
        }
        
        // Show breadcrumbs and update content
        breadcrumbNav.classList.remove('hidden');
        breadcrumbPath.innerHTML = '';
        
        path.forEach((item, index) => {
            // Create breadcrumb item
            const crumb = document.createElement('span');
            crumb.className = 'breadcrumb-item';
            crumb.textContent = item.name || item.type || 'Unnamed';
            crumb.setAttribute('data-element-id', item.id);
            
            // Mark last item as active
            if (index === path.length - 1) {
                crumb.classList.add('active');
            } else {
                // Add click handler to navigate back
                crumb.addEventListener('click', () => {
                    this.navigateToElement(item.id);
                });
            }
            
            breadcrumbPath.appendChild(crumb);
            
            // Add separator (except after last item)
            if (index < path.length - 1) {
                const separator = document.createElement('span');
                separator.className = 'breadcrumb-separator';
                separator.textContent = '›';
                breadcrumbPath.appendChild(separator);
            }
        });
    },

    /**
     * Build navigation path from root element up to main process
     * Uses semantic hierarchy (businessObject.$parent) instead of graphical hierarchy
     * to ensure correct path even when drilled down into subprocesses
     */
    buildNavigationPath(currentRoot, elementRegistry) {
        const path = [];
        let businessObject = currentRoot.businessObject;
        
        // Traverse up the semantic parent chain using businessObject.$parent
        while (businessObject) {
            // Find the corresponding graphical element for this business object
            const graphicalElement = elementRegistry.find(el => el.businessObject === businessObject);
            
            if (graphicalElement) {
                path.unshift({
                    id: graphicalElement.id,
                    name: businessObject.name,
                    type: graphicalElement.type
                });
            }
            
            // Move to semantic parent (this works even when element.parent is null)
            businessObject = businessObject.$parent;
        }
        
        return path;
    },

    /**
     * Navigate to a specific element (drill up)
     */
    navigateToElement(elementId) {
        if (!this.modeler) return;
        
        const canvas = this.modeler.get('canvas');
        const elementRegistry = this.modeler.get('elementRegistry');
        
        const element = elementRegistry.get(elementId);
        if (!element) {
            return;
        }
        
        // Set this element as the new root
        canvas.setRootElement(element);
        
        // Zoom to fit viewport
        setTimeout(() => {
            canvas.zoom('fit-viewport');
        }, 50);
    },

    /**
     * Open a BPMN diagram from XML
     */
    async openDiagram(xml) {
        if (!this.modeler) {
            console.error('[App] Modeler not initialized');
            return;
        }

        try {
            await this.modeler.importXML(xml);
            
            // Initialize breadcrumbs after first diagram load
            if (!this.breadcrumbsInitialized) {
                this.initBreadcrumbs();
                this.breadcrumbsInitialized = true;
            }
            
            // Update breadcrumbs for current view
            const canvas = this.modeler.get('canvas');
            const rootElement = canvas.getRootElement();
            if (rootElement) {
                this.updateBreadcrumbs(rootElement);
            }
            
            // Fix for "non-finite" error: ensure canvas has dimensions before zooming
            // Request animation frame ensures DOM layout is computed
            requestAnimationFrame(() => {
                try {
                    canvas.zoom('fit-viewport');
                } catch (e) {
                    // Silently handle zoom errors for hidden containers
                }
            });
            
        } catch (err) {
            this.ui.showToast('Error rendering diagram: ' + err.message, true);
            console.error('[App] Import error:', err);
        }
    },

    /**
     * Create new blank diagram
     */
    createNew() {
        if (confirm('Discard current changes and create new diagram?')) {
            this.openDiagram(window.BPMNData.defaultDiagram);
            this.ui.showToast('New diagram created');
        }
    },

    /**
     * Toggle simulation mode
     */
    toggleSimulation() {
        if (!this.simulator) {
            this.ui.showToast('Simulation not available', true);
            return;
        }

        const simButton = document.getElementById('btn-simulate');
        const isActive = this.simulator.toggle();
        
        if (isActive) {
            simButton.innerText = 'Stop Simulation';
            simButton.classList.add('active-mode');
        } else {
            simButton.innerText = 'Start Simulation';
            simButton.classList.remove('active-mode');
        }
    },

    /**
     * Reference to UI module (injected after load)
     */
    ui: window.BPMNUI || {
        init: () => {},
        showToast: () => {},
        switchTab: () => {}
    }
};

// Initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.BPMNStudio.init();
    });
} else {
    window.BPMNStudio.init();
}
