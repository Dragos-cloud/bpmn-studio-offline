/**
 * BPMN Data Module
 * Contains default diagram templates
 * 
 * Copyright © 2026 ORAND Advisors
 */

window.BPMNData = {
    /**
     * Default/blank BPMN diagram with single start event
     */
    defaultDiagram: `<?xml version="1.0" encoding="UTF-8"?>
<bpmn2:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
                   xmlns:bpmn2="http://www.omg.org/spec/BPMN/20100524/MODEL" 
                   xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" 
                   xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" 
                   xmlns:di="http://www.omg.org/spec/DD/20100524/DI" 
                   id="sample-diagram" 
                   targetNamespace="http://bpmn.io/schema/bpmn" 
                   xsi:schemaLocation="http://www.omg.org/spec/BPMN/20100524/MODEL BPMN20.xsd">
    <bpmn2:process id="Process_1" isExecutable="false">
        <bpmn2:startEvent id="StartEvent_1" name="Start"/>
    </bpmn2:process>
    <bpmndi:BPMNDiagram id="BPMNDiagram_1">
        <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
            <bpmndi:BPMNShape id="_BPMNShape_StartEvent_2" bpmnElement="StartEvent_1">
                <dc:Bounds height="36.0" width="36.0" x="412.0" y="240.0"/>
                <bpmndi:BPMNLabel>
                    <dc:Bounds height="14.0" width="25.0" x="417.0" y="283.0"/>
                </bpmndi:BPMNLabel>
            </bpmndi:BPMNShape>
        </bpmndi:BPMNPlane>
    </bpmndi:BPMNDiagram>
</bpmn2:definitions>`,

    /**
     * Sample process with parallel gateway (for simulation demo)
     */
    sampleProcess: `<?xml version="1.0" encoding="UTF-8"?>
<bpmn2:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
                   xmlns:bpmn2="http://www.omg.org/spec/BPMN/20100524/MODEL" 
                   xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" 
                   xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" 
                   xmlns:di="http://www.omg.org/spec/DD/20100524/DI" 
                   id="sample-diagram" 
                   targetNamespace="http://bpmn.io/schema/bpmn">
    <bpmn2:process id="Process_1" isExecutable="false">
        <bpmn2:startEvent id="StartEvent_1" name="Start">
            <bpmn2:outgoing>Flow_1</bpmn2:outgoing>
        </bpmn2:startEvent>
        <bpmn2:task id="Task_1" name="Process Request">
            <bpmn2:incoming>Flow_1</bpmn2:incoming>
            <bpmn2:outgoing>Flow_2</bpmn2:outgoing>
        </bpmn2:task>
        <bpmn2:parallelGateway id="Gateway_1" name="Split">
            <bpmn2:incoming>Flow_2</bpmn2:incoming>
            <bpmn2:outgoing>Flow_3</bpmn2:outgoing>
            <bpmn2:outgoing>Flow_4</bpmn2:outgoing>
        </bpmn2:parallelGateway>
        <bpmn2:task id="Task_2" name="Path A">
            <bpmn2:incoming>Flow_3</bpmn2:incoming>
            <bpmn2:outgoing>Flow_5</bpmn2:outgoing>
        </bpmn2:task>
        <bpmn2:task id="Task_3" name="Path B">
            <bpmn2:incoming>Flow_4</bpmn2:incoming>
            <bpmn2:outgoing>Flow_6</bpmn2:outgoing>
        </bpmn2:task>
        <bpmn2:parallelGateway id="Gateway_2" name="Join">
            <bpmn2:incoming>Flow_5</bpmn2:incoming>
            <bpmn2:incoming>Flow_6</bpmn2:incoming>
            <bpmn2:outgoing>Flow_7</bpmn2:outgoing>
        </bpmn2:parallelGateway>
        <bpmn2:endEvent id="EndEvent_1" name="End">
            <bpmn2:incoming>Flow_7</bpmn2:incoming>
        </bpmn2:endEvent>
        <bpmn2:sequenceFlow id="Flow_1" sourceRef="StartEvent_1" targetRef="Task_1"/>
        <bpmn2:sequenceFlow id="Flow_2" sourceRef="Task_1" targetRef="Gateway_1"/>
        <bpmn2:sequenceFlow id="Flow_3" sourceRef="Gateway_1" targetRef="Task_2"/>
        <bpmn2:sequenceFlow id="Flow_4" sourceRef="Gateway_1" targetRef="Task_3"/>
        <bpmn2:sequenceFlow id="Flow_5" sourceRef="Task_2" targetRef="Gateway_2"/>
        <bpmn2:sequenceFlow id="Flow_6" sourceRef="Task_3" targetRef="Gateway_2"/>
        <bpmn2:sequenceFlow id="Flow_7" sourceRef="Gateway_2" targetRef="EndEvent_1"/>
    </bpmn2:process>
    <bpmndi:BPMNDiagram id="BPMNDiagram_1">
        <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
            <bpmndi:BPMNShape id="_BPMNShape_StartEvent" bpmnElement="StartEvent_1">
                <dc:Bounds x="152" y="102" width="36" height="36"/>
            </bpmndi:BPMNShape>
            <bpmndi:BPMNShape id="_BPMNShape_Task_1" bpmnElement="Task_1">
                <dc:Bounds x="240" y="80" width="100" height="80"/>
            </bpmndi:BPMNShape>
            <bpmndi:BPMNShape id="_BPMNShape_Gateway_1" bpmnElement="Gateway_1">
                <dc:Bounds x="395" y="95" width="50" height="50"/>
            </bpmndi:BPMNShape>
            <bpmndi:BPMNShape id="_BPMNShape_Task_2" bpmnElement="Task_2">
                <dc:Bounds x="500" y="40" width="100" height="80"/>
            </bpmndi:BPMNShape>
            <bpmndi:BPMNShape id="_BPMNShape_Task_3" bpmnElement="Task_3">
                <dc:Bounds x="500" y="140" width="100" height="80"/>
            </bpmndi:BPMNShape>
            <bpmndi:BPMNShape id="_BPMNShape_Gateway_2" bpmnElement="Gateway_2">
                <dc:Bounds x="655" y="95" width="50" height="50"/>
            </bpmndi:BPMNShape>
            <bpmndi:BPMNShape id="_BPMNShape_EndEvent" bpmnElement="EndEvent_1">
                <dc:Bounds x="762" y="102" width="36" height="36"/>
            </bpmndi:BPMNShape>
        </bpmndi:BPMNPlane>
    </bpmndi:BPMNDiagram>
</bpmn2:definitions>`
};
