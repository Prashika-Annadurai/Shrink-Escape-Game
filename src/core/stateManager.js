import { GAME_STATES } from './constants.js';

/**
 * Manages top-level game lifecycle states and notifies listeners on transitions.
 */
export class StateManager {
  constructor(initialState = GAME_STATES.LOADING) {
    this.currentState = initialState;
    this.previousState = null;
    this.listeners = new Set();
  }

  get state() {
    return this.currentState;
  }

  setState(nextState) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      throw new Error(`Invalid game state: "${nextState}"`);
    }
    if (this.currentState === nextState) {
      return;
    }

    this.previousState = this.currentState;
    this.currentState = nextState;

    for (const listener of this.listeners) {
      listener(this.currentState, this.previousState);
    }
  }

  is(state) {
    return this.currentState === state;
  }

  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
