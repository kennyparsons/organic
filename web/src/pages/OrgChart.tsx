import { useEffect, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import * as dagre from 'dagre';
import { useOrg } from '../context/OrgContext';
import PersonNode from '../components/PersonNode';
import { api } from '../lib/api';
import { useTitle } from '../hooks/useTitle';

const nodeTypes = {
  person: PersonNode,
};

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 220;
const nodeHeight = 100;

const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
  dagreGraph.setGraph({ rankdir: 'TB' });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    if (nodeWithPosition) {
      // Shift position so it centers correctly relative to ReactFlow's anchor
      node.position = {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      };
    }
    return node;
  });

  return { nodes: layoutedNodes, edges };
};

const OrgChartInner = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const { fitView } = useReactFlow();
  const { orgId } = useOrg();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!orgId) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [people, relationships] = await Promise.all([
          api.get('/people', { 'X-Org-ID': orgId }),
          api.get('/relationships', { 'X-Org-ID': orgId })
        ]);

        const initialNodes: Node[] = people.map((person: any) => ({
          id: person.id,
          type: 'person',
          data: {
            name: person.name,
            title: person.title,
            role: person.effective_role || person.effectiveRole, // Handle casing diffs
            photoUrl: person.photo_url || person.photoUrl,
          },
          position: { x: 0, y: 0 },
        }));

        const initialEdges: Edge[] = relationships.map((rel: any) => ({
          id: rel.id,
          source: rel.to_person_id || rel.toPersonId, // Manager (source) -> Employee (target)
          target: rel.from_person_id || rel.fromPersonId, // Employee
          type: 'smoothstep',
          animated: rel.type === 'project',
          style: { 
            stroke: rel.type === 'manager' ? '#94a3b8' : '#10b981', 
            strokeWidth: 2,
            strokeDasharray: rel.type === 'manager' ? '0' : '5,5'
          },
        }));

        const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
          initialNodes,
          initialEdges
        );

        setNodes(layoutedNodes);
        setEdges(layoutedEdges);

        // Fit view after a brief delay to ensure nodes are rendered
        setTimeout(() => fitView(), 100);

      } catch (err) {
        console.error('Error fetching graph data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [orgId, setNodes, setEdges, fitView]);

  if (!orgId) {
    return <div className="p-8 text-center text-gray-500">Please select an organization.</div>;
  }

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading chart...</div>;
  }

  if (nodes.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-xl border border-gray-200 h-[calc(100vh-100px)] flex items-center justify-center flex-col">
        <p className="text-lg font-medium">No people found in this organization.</p>
        <p className="text-sm mt-2">Add people via the People page or select a different organization.</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-240px)] w-full bg-slate-50 rounded-xl border border-gray-200 overflow-hidden shadow-inner">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
        minZoom={0.1}
      >
        <Background gap={16} size={1} color="#e2e8f0" />
        <Controls />
      </ReactFlow>
    </div>
  );
};

export default function OrgChart() {
  useTitle('Org Chart');
  return (
    <ReactFlowProvider>
      <div className="space-y-4 h-full">
        <div>
           <h1 className="text-3xl font-bold text-gray-900">Org Chart</h1>
           <p className="text-gray-600 mt-1">Visualizing reporting structures.</p>
        </div>
        <OrgChartInner />
      </div>
    </ReactFlowProvider>
  );
}