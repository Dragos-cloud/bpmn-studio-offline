/**
 * TokenSimulator - Custom BPMN Token Simulation Engine
 * 
 * Provides enterprise-grade token flow animation without external plugins.
 * Supports:
 * - Start Event triggering
 * - Parallel Gateway (AND) - split and join logic
 * - Exclusive Gateway (XOR) - random path selection
 * - Token visualization with overlays
 * - Flow highlighting during animation
 * 
 * Copyright © 2026 ORAND Advisors
 */

class TokenSimulator {
    constructor(modeler) {
        this.modeler = modeler;
        this.active = false;
        this.overlays = modeler.get('overlays');
        this.elementRegistry = modeler.get('elementRegistry');
        this.eventBus = modeler.get('eventBus');
        this.canvas = modeler.get('canvas');
        this.gatewayState = {}; // State to track Parallel Gateway Join conditions
        
        this.handleClick = this.handleClick.bind(this);
    }

    toggle() {
        this.active = !this.active;
        const palette = document.querySelector('.djs-palette');
        
        if (this.active) {
            // Enable Simulation Mode
            this.gatewayState = {}; // Reset state on start
            this.eventBus.on('element.click', 1000, this.handleClick);
            if(palette) palette.style.display = 'none'; // Hide palette
            window.BPMNStudio.ui.showToast("Simulation Mode: Click a Start Event to begin flow.");
            return true;
        } else {
            // Disable Simulation Mode
            this.eventBus.off('element.click', this.handleClick);
            this.overlays.remove({ type: 'simulation-token' });
            this.gatewayState = {};
            
            // Cleanup any active flow highlights immediately
            document.querySelectorAll('.simulation-active-flow').forEach(el => {
                el.classList.remove('simulation-active-flow');
            });

            if(palette) palette.style.display = 'block'; // Show palette
            return false;
        }
    }

    handleClick(event) {
        if (!this.active) return;
        
        const element = event.element;
        
        // Only allow triggering from Start Events
        if (element.type === 'bpmn:StartEvent') {
            // Stop the modeler's default selection behavior
            event.preventDefault();
            event.stopPropagation();
            
            this.spawnToken(element);
        }
    }

    spawnToken(element) {
        this.showTokenAt(element);
        
        // Find outgoing flows
        const outgoing = element.outgoing || [];
        
        if (outgoing.length === 0) {
            window.BPMNStudio.ui.showToast("Process finished (End Event).");
            return;
        }

        // Simulate processing time then move
        setTimeout(() => {
            this.processOutgoing(element, outgoing);
        }, 500);
    }

    processOutgoing(sourceElement, outgoingFlows) {
        // Logic for Split/Forking at Gateways or Tasks
        let flowsToFollow = [];

        if (sourceElement.type === 'bpmn:ParallelGateway') {
            // SPLIT Rule: Create a token for EVERY outgoing sequence flow
            flowsToFollow = outgoingFlows;
            if(outgoingFlows.length > 1) {
                 window.BPMNStudio.ui.showToast(`Parallel Split: ${outgoingFlows.length} tokens generated.`);
            }
        } else if (sourceElement.type === 'bpmn:ExclusiveGateway') {
            // XOR Split: Follow ONE path (Random for now)
            const random = Math.floor(Math.random() * outgoingFlows.length);
            flowsToFollow = [outgoingFlows[random]];
            window.BPMNStudio.ui.showToast("Exclusive Gateway: Taking path " + (random + 1));
        } else {
            // Normal task/event: Follow all (usually just one)
            flowsToFollow = outgoingFlows;
        }

        flowsToFollow.forEach(flow => {
            this.animateToken(flow);
        });
    }

    animateToken(sequenceFlow) {
        const target = sequenceFlow.target;
        
        // Visual feedback on the flow - toggle class
        const gfx = this.elementRegistry.getGraphics(sequenceFlow);
        gfx.classList.add('simulation-active-flow');
        
        setTimeout(() => {
            // Restore style
            gfx.classList.remove('simulation-active-flow');
            
            // Logic for Arrival at next element
            if (this.active) {
                this.handleTokenArrival(target, sequenceFlow);
            }
        }, 800);
    }

    handleTokenArrival(targetElement, incomingFlow) {
        // JOIN Rule: Check if we need to wait at a Parallel Gateway
        if (targetElement.type === 'bpmn:ParallelGateway') {
            const incoming = targetElement.incoming || [];
            // Only enforce join rule if there is more than 1 incoming connection
            if (incoming.length > 1) {
                this.handleParallelJoin(targetElement, incomingFlow);
                return;
            }
        }

        // Default behavior (Pass-through for Tasks, Events, Exclusive Gateways, or Parallel Split start)
        this.spawnToken(targetElement);
    }

    handleParallelJoin(gateway, incomingFlow) {
        const id = gateway.id;
        
        // Initialize state for this gateway if needed
        if (!this.gatewayState[id]) {
            this.gatewayState[id] = new Set();
        }
        
        // Mark this specific incoming path as having delivered a token
        this.gatewayState[id].add(incomingFlow.id);
        
        // Visual feedback: Show a token briefly waiting at the gateway
        this.showTokenAt(gateway);
        
        // Check if ALL incoming paths have delivered a token
        const requiredFlows = gateway.incoming.map(f => f.id);
        const arrivedFlows = this.gatewayState[id];
        
        const allArrived = requiredFlows.every(flowId => arrivedFlows.has(flowId));
        
        if (allArrived) {
            // JOIN Rule Met: N tokens in -> 1 token out
            // Reset state for future traversals
            delete this.gatewayState[id];
            window.BPMNStudio.ui.showToast("Parallel Join: All tokens arrived. Merging...");
            
            // Proceed after a short sync delay
            setTimeout(() => {
                this.spawnToken(gateway);
            }, 500);
        } else {
            // Wait for others
            window.BPMNStudio.ui.showToast(`Parallel Join: Waiting (${arrivedFlows.size}/${requiredFlows.length} paths)...`);
        }
    }

    showTokenAt(element) {
        // Add token overlay
        const overlayId = this.overlays.add(element, 'simulation-token', {
            position: {
                bottom: 10,
                right: 10
            },
            html: '<div class="simulation-token"></div>'
        });

        // Remove token after brief pause (simulating processing)
        setTimeout(() => {
            this.overlays.remove(overlayId);
        }, 600);
    }
}

// Export for module usage
window.TokenSimulator = TokenSimulator;
