/**
 * BPMN Studio - UI Module
 * Handles tabs, toast notifications, and file operations
 * 
 * Copyright © 2026 ORAND Advisors
 */

window.BPMNUI = {
    /**
     * Switch between tabs
     */
    switchTab(tabId) {
        // Hide all tab content
        document.querySelectorAll('.tab-content').forEach(el => {
            el.classList.remove('active');
        });
        
        // Deactivate all tab buttons
        document.querySelectorAll('.tab-btn').forEach(el => {
            el.classList.remove('active');
        });
        
        // Show selected tab content
        const tabContent = document.getElementById(tabId);
        if (tabContent) {
            tabContent.classList.add('active');
        }
        
        // Activate selected tab button
        const btns = document.querySelectorAll('.tab-btn');
        btns.forEach(btn => {
            const btnText = btn.innerText.toLowerCase();
            if (
                (tabId === 'workspace' && btnText.includes('workspace')) ||
                (tabId === 'docs' && (btnText.includes('guide') || btnText.includes('docs')))
            ) {
                btn.classList.add('active');
            }
        });
        
        // If switching back to workspace, refresh BPMN view
        if (tabId === 'workspace' && window.BPMNStudio.modeler) {
            requestAnimationFrame(() => {
                const canvas = window.BPMNStudio.modeler.get('canvas');
                try {
                    canvas.resized(); // Tell bpmn-js container resized
                    canvas.zoom('fit-viewport');
                } catch (e) {
                    // Silently handle resize/zoom errors
                }
            });
        }
    },

    /**
     * Switch between sub-tabs (in User Guide)
     */
    switchSubTab(subTabId) {
        // Hide all sub-tab content
        document.querySelectorAll('.sub-tab-content').forEach(el => {
            el.classList.remove('active');
        });
        
        // Deactivate all sub-tab buttons
        document.querySelectorAll('.sub-tab-btn').forEach(el => {
            el.classList.remove('active');
        });
        
        // Show selected sub-tab content
        const subTabContent = document.getElementById(subTabId);
        if (subTabContent) {
            subTabContent.classList.add('active');
        }
        
        // Find and activate the corresponding button
        const btns = document.querySelectorAll('.sub-tab-btn');
        btns.forEach(btn => {
            const onclick = btn.getAttribute('onclick');
            if (onclick && onclick.includes(`'${subTabId}'`)) {
                btn.classList.add('active');
            }
        });
        
        // Scroll to top of docs container
        const docsContainer = document.querySelector('.docs-container');
        if (docsContainer) {
            docsContainer.scrollTop = 0;
        }
    },

    /**
     * Show toast notification
     */
    showToast(message, isError = false) {
        const messageBox = document.getElementById('message-box');
        if (!messageBox) return;
        
        messageBox.innerText = message;
        messageBox.style.display = 'block';
        messageBox.style.borderLeftColor = isError ? 'var(--error)' : 'var(--orand-orange)';
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            messageBox.style.display = 'none';
        }, 3000);
    },

    /**
     * Trigger file upload dialog
     */
    triggerUpload() {
        const fileInput = document.getElementById('file-input');
        if (fileInput) {
            fileInput.click();
        }
    },

    /**
     * Handle file upload
     */
    handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            const xml = e.target.result;
            window.BPMNStudio.openDiagram(xml);
            window.BPMNUI.showToast('File opened successfully');
        };
        
        reader.onerror = function() {
            window.BPMNUI.showToast('Error reading file', true);
        };
        
        reader.readAsText(file);
        
        // Reset input so same file can be selected again
        event.target.value = '';
    },

    /**
     * Handle drag and drop file upload
     */
    handleFileDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        
        const file = event.dataTransfer.files[0];
        if (!file) return;
        
        if (file.name.endsWith('.bpmn') || file.name.endsWith('.xml')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                window.BPMNStudio.openDiagram(e.target.result);
                window.BPMNUI.showToast('File dropped and opened');
            };
            reader.readAsText(file);
        } else {
            window.BPMNUI.showToast('Please drop a valid .bpmn or .xml file', true);
        }
    },

    /**
     * Prevent default drag over behavior
     */
    handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
    },

    /**
     * Initialize UI event listeners
     */
    init() {
        // File input change
        const fileInput = document.getElementById('file-input');
        if (fileInput) {
            fileInput.addEventListener('change', this.handleFileUpload);
        }

        // Drag and drop
        window.addEventListener('dragover', this.handleDragOver);
        window.addEventListener('drop', this.handleFileDrop);
    }
};
