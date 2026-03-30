/**
 * BPMN Export Module
 * Handles export to BPMN XML and SVG formats
 * 
 * Copyright © 2026 ORAND Advisors
 */

window.BPMNExport = {
    /**
     * Export diagram as BPMN XML
     */
    async exportBPMN() {
        try {
            const modeler = window.BPMNStudio.modeler;
            if (!modeler) {
                throw new Error('Modeler not initialized');
            }

            const result = await modeler.saveXML({ format: true });
            const xml = result.xml;
            
            this.downloadFile(xml, 'diagram.bpmn', 'application/xml');
            window.BPMNStudio.ui.showToast('Exported diagram.bpmn');
            
        } catch (err) {
            window.BPMNStudio.ui.showToast('Error exporting BPMN: ' + err.message, true);
            console.error('Export error:', err);
        }
    },

    /**
     * Export diagram as SVG
     */
    async exportSVG() {
        try {
            const modeler = window.BPMNStudio.modeler;
            if (!modeler) {
                throw new Error('Modeler not initialized');
            }

            const result = await modeler.saveSVG();
            const svg = result.svg;
            
            this.downloadFile(svg, 'diagram.svg', 'image/svg+xml');
            window.BPMNStudio.ui.showToast('Exported diagram.svg');
            
        } catch (err) {
            window.BPMNStudio.ui.showToast('Error exporting SVG: ' + err.message, true);
            console.error('Export error:', err);
        }
    },

    /**
     * Helper to trigger file download
     */
    downloadFile(data, filename, mimeType) {
        const blob = new Blob([data], { type: mimeType });
        const url = window.URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        
        // Cleanup
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    },

    /**
     * Get current diagram as XML string (for saving state)
     */
    async getDiagramXML() {
        try {
            const modeler = window.BPMNStudio.modeler;
            if (!modeler) {
                return null;
            }

            const result = await modeler.saveXML({ format: true });
            return result.xml;
            
        } catch (err) {
            console.error('Error getting diagram XML:', err);
            return null;
        }
    },

    /**
     * Export diagram as PDF with documentation
     * Requires jsPDF library loaded
     * Includes both main process and sub-process if drilled down
     */
    async exportPDF() {
        try {
            const modeler = window.BPMNStudio.modeler;
            if (!modeler) {
                throw new Error('Modeler not initialized');
            }

            // Check if jsPDF is loaded
            if (typeof window.jspdf === 'undefined') {
                throw new Error('jsPDF library not loaded');
            }

            const { jsPDF } = window.jspdf;
            const canvas = modeler.get('canvas');
            const elementRegistry = modeler.get('elementRegistry');
            const currentRoot = canvas.getRootElement();
            
            // Determine if we're in a sub-process view
            const isSubProcess = currentRoot.type === 'bpmn:SubProcess';
            
            // Get main process root
            let mainProcessRoot = currentRoot;
            if (isSubProcess) {
                // Find the main process (top-level)
                const allElements = elementRegistry.getAll();
                mainProcessRoot = allElements.find(el => 
                    (el.type === 'bpmn:Process' || el.type === 'bpmn:Collaboration') && !el.parent
                ) || currentRoot;
            }

            // Create PDF
            const doc = new jsPDF('p', 'mm', 'a4');
            let pageNumber = 0;

            // Helper function to add a diagram page
            const addDiagramPage = async (rootElement, title) => {
                return new Promise(async (resolve, reject) => {
                    // Set root to get correct SVG
                    canvas.setRootElement(rootElement);
                    await new Promise(r => setTimeout(r, 100)); // Wait for render
                    
                    const { svg } = await modeler.saveSVG();
                    
                    const img = new Image();
                    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
                    const url = URL.createObjectURL(svgBlob);

                    img.onload = () => {
                        if (pageNumber > 0) {
                            doc.addPage();
                        }
                        pageNumber++;

                        const maxWidth = 190;
                        const maxHeight = 240;
                        const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
                        const pdfWidth = img.width * scale;
                        const pdfHeight = img.height * scale;

                        doc.setFontSize(16);
                        doc.setFont("helvetica", "bold");
                        doc.setTextColor(0);
                        doc.text(title, 10, 15);

                        const canvasEl = document.createElement('canvas');
                        canvasEl.width = img.width;
                        canvasEl.height = img.height;
                        const ctx = canvasEl.getContext('2d');
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);
                        ctx.drawImage(img, 0, 0);
                        const imgData = canvasEl.toDataURL('image/jpeg', 1.0);

                        doc.addImage(imgData, 'JPEG', 10, 25, pdfWidth, pdfHeight);

                        doc.setFontSize(10);
                        doc.setTextColor(150);
                        doc.setFont("helvetica", "normal");
                        doc.text("ORAND Advisors | Business Consulting & Process Improvement", 105, 290, { align: 'center' });

                        URL.revokeObjectURL(url);
                        resolve();
                    };

                    img.onerror = () => {
                        URL.revokeObjectURL(url);
                        reject(new Error('Failed to load diagram image'));
                    };

                    img.src = url;
                });
            };

            // Add main process diagram
            const mainProcessName = mainProcessRoot.businessObject?.name || 'Main Process';
            await addDiagramPage(mainProcessRoot, mainProcessName);

            // Add sub-process diagram if we're in a sub-process view
            if (isSubProcess) {
                const subProcessName = currentRoot.businessObject?.name || 'Sub-Process';
                await addDiagramPage(currentRoot, subProcessName);
            }

            // Restore original view
            canvas.setRootElement(currentRoot);

            // Restore original view
            canvas.setRootElement(currentRoot);

            // Add documentation pages
            doc.addPage();
            let y = 20;
            const lineHeight = 7;

            doc.setTextColor(0);
            doc.setFontSize(16);
            doc.text("Process Documentation", 10, y);
            y += 15;

            // Helper function to get documentation
            function getDocumentation(element) {
                if (!element || !element.businessObject) return '';
                const bo = element.businessObject;
                const docs = bo.documentation;
                return (docs && docs.length) ? docs[0].text : '';
            }

            // Get elements to document (both main process and sub-process if applicable)
            const allElements = elementRegistry.getAll();
            let elementsToDocument = [];

            if (isSubProcess) {
                // Document main process first, then sub-process
                const mainElements = allElements.filter(el => 
                    el.parent === mainProcessRoot || el === mainProcessRoot
                );
                const subElements = allElements.filter(el => 
                    el.parent === currentRoot || el === currentRoot
                );
                
                // Add section header for main process
                doc.setFontSize(14);
                doc.setFont("helvetica", "bold");
                doc.text(`Main Process: ${mainProcessName}`, 10, y);
                y += 10;
                
                elementsToDocument = this.sortElementsByFlow(mainElements, modeler);
                y = this.documentElements(doc, elementsToDocument, y, lineHeight, getDocumentation);
                
                // Add section header for sub-process
                if (y > 270) {
                    doc.setFontSize(10);
                    doc.setTextColor(150);
                    doc.text("ORAND Advisors | Business Consulting & Process Improvement", 105, 290, { align: 'center' });
                    doc.addPage();
                    y = 20;
                }
                
                doc.setTextColor(0);
                doc.setFontSize(14);
                doc.setFont("helvetica", "bold");
                doc.text(`Sub-Process: ${currentRoot.businessObject?.name || 'Unnamed'}`, 10, y);
                y += 10;
                
                elementsToDocument = this.sortElementsByFlow(subElements, modeler);
                y = this.documentElements(doc, elementsToDocument, y, lineHeight, getDocumentation);
            } else {
                // Document only main process
                const elements = allElements.filter(el => 
                    el.parent === currentRoot || el === currentRoot
                );
                elementsToDocument = this.sortElementsByFlow(elements, modeler);
                y = this.documentElements(doc, elementsToDocument, y, lineHeight, getDocumentation);
            }

            // Final footer
            if (y > 270) {
                doc.addPage();
            }
            doc.setFontSize(10);
            doc.setTextColor(150);
            doc.text("ORAND Advisors | Business Consulting & Process Improvement", 105, 290, { align: 'center' });

            // Generate filename
            const filename = isSubProcess && currentRoot.businessObject?.name
                ? `${currentRoot.businessObject.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}-diagram.pdf`
                : 'process-diagram.pdf';

            // Save PDF
            doc.save(filename);
            window.BPMNStudio.ui.showToast(`Exported ${filename}`);

        } catch (err) {
            window.BPMNStudio.ui.showToast('Error exporting PDF: ' + err.message, true);
            console.error('PDF export error:', err);
        }
    },

    /**
     * Sort elements by following sequence flows
     */
    sortElementsByFlow(elements, modeler) {
                const sortedElements = [];
                const visited = new Set();
                
                // Helper to get outgoing sequence flows
                function getOutgoing(element) {
                    const bo = element.businessObject;
                    return bo.outgoing || [];
                }
                
                // Helper to find element by ID
                function findElement(id) {
                    return elements.find(el => el.id === id);
                }
                
                // Depth-first traversal following sequence flows
                function traverse(element) {
                    if (!element || visited.has(element.id)) return;
                    
                    const bo = element.businessObject;
                    
                    // Skip certain element types during traversal
                    if (element.type === 'label' ||
                        element.type === 'bpmn:SequenceFlow' ||
                        element.type === 'bpmn:DataInputAssociation' ||
                        element.type === 'bpmn:DataOutputAssociation') {
                        visited.add(element.id);
                        return;
                    }
                    
                    visited.add(element.id);
                    sortedElements.push(element);
                    
                    // Get outgoing flows
                    const outgoing = getOutgoing(element);
                    
                    if (outgoing.length === 0) {
                        // No outgoing, we're done with this branch
                        return;
                    } else if (outgoing.length === 1) {
                        // Single outgoing, follow it
                        const targetRef = outgoing[0].targetRef;
                        if (targetRef) {
                            const target = findElement(targetRef.id);
                            traverse(target);
                        }
                    } else {
                        // Multiple outgoing (gateway split) - sort by Y position (top to bottom)
                        const targets = outgoing
                            .map(flow => {
                                const targetRef = flow.targetRef;
                                return targetRef ? findElement(targetRef.id) : null;
                            })
                            .filter(t => t !== null)
                            .sort((a, b) => (a.y || 0) - (b.y || 0));
                        
                        // Traverse each branch completely before moving to next
                        targets.forEach(target => {
                            traverseBranch(target);
                        });
                    }
                }
                
                // Traverse a complete branch until convergence or end
                function traverseBranch(element) {
                    if (!element || visited.has(element.id)) return;
                    
                    const bo = element.businessObject;
                    
                    // Skip certain element types
                    if (element.type === 'label' ||
                        element.type === 'bpmn:SequenceFlow' ||
                        element.type === 'bpmn:DataInputAssociation' ||
                        element.type === 'bpmn:DataOutputAssociation') {
                        visited.add(element.id);
                        return;
                    }
                    
                    visited.add(element.id);
                    sortedElements.push(element);
                    
                    // Get outgoing flows
                    const outgoing = getOutgoing(element);
                    
                    if (outgoing.length === 1) {
                        const targetRef = outgoing[0].targetRef;
                        if (targetRef) {
                            const target = findElement(targetRef.id);
                            // Check if target is a converging gateway (has multiple incoming)
                            const targetBo = target?.businessObject;
                            const incoming = targetBo?.incoming || [];
                            if (incoming.length > 1) {
                                // This is convergence point, don't follow yet
                                return;
                            }
                            traverseBranch(target);
                        }
                    }
                }
                
                // Find start events
                const startEvents = elements.filter(el => 
                    el.type === 'bpmn:StartEvent' && !visited.has(el.id)
                );
                
                // Traverse from each start event
                startEvents.forEach(start => traverse(start));
                
                // Add any remaining elements sorted by position
                const remaining = elements.filter(el => !visited.has(el.id));
                remaining.sort((a, b) => {
                    const xDiff = (a.x || 0) - (b.x || 0);
                    if (Math.abs(xDiff) < 100) {
                        return (a.y || 0) - (b.y || 0);
                    }
                    return xDiff;
                });
                
                sortedElements.push(...remaining);
                
                return sortedElements;
    },

    /**
     * Document elements in PDF
     */
    documentElements(doc, elements, y, lineHeight, getDocumentation) {
        elements.forEach(el => {
            // Skip labels, process root, and flows for the documentation list
            if (el.type === 'label' ||
                el.type === 'bpmn:Process' ||
                el.type === 'bpmn:Collaboration' ||
                el.type === 'bpmn:SequenceFlow' ||
                el.type === 'bpmn:DataInputAssociation' ||
                el.type === 'bpmn:DataOutputAssociation') return;

            if (y > 270) {
                doc.setFontSize(10);
                doc.setTextColor(150);
                doc.text("ORAND Advisors | Business Consulting & Process Improvement", 105, 290, { align: 'center' });
                doc.addPage();
                y = 20;
                doc.setTextColor(0);
            }

            const bo = el.businessObject;
            const name = bo.name || "(Unnamed)";
            const type = el.type.replace('bpmn:', '');
            const documentation = getDocumentation(el);

            doc.setFontSize(12);
            doc.setFont("helvetica", "bold");
            doc.text(`${type}: ${name}`, 10, y);
            y += lineHeight;

            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");

            if (documentation) {
                const splitDoc = doc.splitTextToSize("Documentation: " + documentation, 175);
                doc.text(splitDoc, 15, y);
                y += (splitDoc.length * lineHeight);
            } else {
                doc.setTextColor(150);
                doc.text("No documentation available.", 15, y);
                doc.setTextColor(0);
                y += lineHeight;
            }

            y += 5;
        });
        
        return y;
    }
};
