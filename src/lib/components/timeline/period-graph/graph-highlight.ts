import { getContext, setContext } from 'svelte';

export interface GraphHighlightContext {
	readonly activeMovementId: string | null;
	setActiveMovement(movementId: string | null): void;
}

const GRAPH_HIGHLIGHT_KEY = Symbol('period-graph-highlight');

export function setGraphHighlightContext(context: GraphHighlightContext) {
	setContext(GRAPH_HIGHLIGHT_KEY, context);
}

export function getGraphHighlightContext(): GraphHighlightContext | undefined {
	return getContext<GraphHighlightContext | undefined>(GRAPH_HIGHLIGHT_KEY);
}
