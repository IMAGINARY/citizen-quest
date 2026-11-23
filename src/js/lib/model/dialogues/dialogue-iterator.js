const LogicParser = require('./logic-parser');

/**
 * Iterates through a dialogue tree.
 */
class DialogueIterator {
  /**
   * Creates a new iterator for the given dialogue.
   *
   * @param {Dialogue} dialogue
   * @param {DialogueIteratorContext} context
   */
  constructor(dialogue, context) {
    this.dialogue = dialogue;
    this.context = context;
    this.conditionParser = new LogicParser(context);
    this.reset();
  }

  /**
   * Resets the iterator to the beginning of the dialogue.
   */
  reset() {
    this.activeNode = this.dialogue.root;
  }

  /**
   * Returns true if the iterator has reached the end of the dialogue.
   * @returns {boolean}
   */
  isEnd() {
    return this.activeNode === null;
  }

  /**
   * Returns the current active node.
   * @returns {*|null}
   */
  getActiveNode() {
    return this.activeNode;
  }

  /**
   * Returns responses in the current active node that have all their conditions met.
   *
   * @returns {Array|null}
   */
  getEnabledResponses() {
    if (this.activeNode === null) {
      return null;
    }

    if (!this.activeNode.responses) {
      return null;
    }

    return this.activeNode.responses
      .filter((response) => !response.cond || !!this.conditionParser.evaluate(response.cond));
  }

  /**
   * Returns the response with the given ID in the active node.
   *
   * @param {string} responseId
   * @returns {Object|null}
   */
  getResponse(responseId) {
    if (this.activeNode === null) {
      return null;
    }

    if (!this.activeNode.responses) {
      return null;
    }

    return this.activeNode.responsesById[responseId];
  }

  /**
   * Advances the iterator to the next node.
   *
   * @throws Error if the active node type is unknown.
   */
  next() {
    if (this.activeNode === null) {
      return;
    }

    const enabledResponses = this.getEnabledResponses();
    if (enabledResponses && enabledResponses.length > 0) {
      throw new Error(`Can't use next() on a node of type 'statement' with responses (${this.activeNode.id}:${this.dialogue.root.id})`);
    }

    this.setFlags(this.activeNode.set);

    // Collections first try to enter one of their children. Statements and
    // effects have nothing to enter: they are finished as soon as they're left.
    let transitioned = false;
    switch (this.activeNode.type) {
      case 'statement':
      case 'effect':
        break;
      case 'root':
      case 'first':
      case 'sequence':
        // A sequence is entered through its first enabled item, just like a
        // 'first'. They differ in what happens when that item finishes (see
        // continueAfter).
        transitioned = this.nextOnFirst();
        break;
      case 'random':
        transitioned = this.nextOnRandom();
        break;
      case 'cycle':
        transitioned = this.nextOnCycle();
        break;
      default:
        throw new Error(`Unknown node type: ${this.activeNode.type} (${this.activeNode.id}:${this.dialogue.root.id})`);
    }
    if (transitioned === false) {
      transitioned = this.continueAfter(this.activeNode);
    }
    if (transitioned === false) {
      this.activeNode = null;
    }
  }

  nextWithResponse(responseId) {
    if (this.activeNode === null) {
      return;
    }

    if (this.activeNode.responses === undefined) {
      throw new Error(`Can't use nextWithResponse on a node without responses (${this.activeNode.type}:${this.dialogue.root.id})`);
    }

    const response = this.activeNode.responsesById[responseId];
    if (!response) {
      throw new Error(`Unknown response id: ${responseId} (${this.activeNode.id}:${this.dialogue.root.id})`);
    }

    this.setFlags(this.activeNode.set);
    this.setFlags(response.set);
    if (response.then) {
      this.goTo(response.then);
      return;
    }

    if (!this.continueAfter(this.activeNode)) {
      this.activeNode = null;
    }
  }

  /**
   * Jumps to a node identified by its id.
   *
   * @private
   * @throws Error if the node id is not found.
   * @param {string} nodeId
   */
  goTo(nodeId) {
    const nextNode = this.dialogue.getNode(nodeId);
    if (nextNode === undefined) {
      throw new Error(`Can't find node id: ${nodeId} (active node = ${this.activeNode}:${this.dialogue.root.id})`);
    }
    this.activeNode = nextNode;
  }

  getEnabledItems(items) {
    if (!items) return [];
    return items.filter((item) => {
      try {
        return (item.cond === undefined || items.cond === null || item.cond.trim() === ''
          || this.conditionParser.evaluate(item.cond));
      } catch (e) {
        throw new Error(`Error parsing condition: ${item.cond} (${this.activeNode.id}:${this.dialogue.root.id}): ${e.message}`);
      }
    });
  }

  /**
   * Applies the flag assignment expressions of a `set` property (e.g. "myFlag",
   * "score += 1"), which holds either a single expression or an array of them.
   *
   * @private
   * @param {string|Array<string>} [assignments]
   */
  setFlags(assignments) {
    if (!assignments) return;
    [assignments].flat().forEach((assignment) => {
      this.processAssignment(assignment);
    });
  }

  processAssignment(assignment) {
    // Parse through a regex
    // flag ((operator) intLiteral)?
    const match = assignment.match(/([a-zA-Z_][.a-zA-Z0-9_]*)(\s*([+-]?=)\s*([0-9]{1,3}))?/);
    if (!match) {
      throw new Error(`Invalid assignment: ${assignment} (${this.activeNode.id}:${this.dialogue.root.id})`);
    }
    const [, flag, , operator, intLiteral] = match;
    if (operator === undefined) {
      this.context.flags.touch(flag);
    }
    if (operator === '=') {
      this.context.flags.set(flag, parseInt(intLiteral, 10));
    }
    if (operator === '+=') {
      this.context.flags.inc(flag, parseInt(intLiteral, 10));
    }
    if (operator === '-=') {
      this.context.flags.dec(flag, parseInt(intLiteral, 10));
    }
  }

  /**
   * Enters the first enabled item of the active node. Used by 'first',
   * 'sequence' and the root node.
   *
   * @private
   * @returns {boolean} true if an item was entered, false if none is enabled.
   */
  nextOnFirst() {
    const matchingItems = this.getEnabledItems(this.activeNode.items);
    if (matchingItems.length > 0) {
      [this.activeNode] = matchingItems;
      return true;
    }
    return false;
  }

  /**
   * Jumps to the next node when the active node is of type 'random'
   *
   * @private
   * @returns {boolean} true if the transition to the next node was successful.
   */
  nextOnRandom() {
    const matchingItems = this.getEnabledItems(this.activeNode.items);
    if (matchingItems.length > 0) {
      const index = this.context.random(matchingItems.length);
      this.activeNode = matchingItems[index];
      return true;
    }
    return false;
  }

  nextOnCycle() {
    const lastCycleId = this.context.getLastCycleId(this.activeNode.id);
    // Order the items starting with the one right after the last cycle index
    // and then wrapping around to the beginning of the list.
    const { items } = this.activeNode;
    const lastCycleIndex = items.findIndex((item) => item.id === lastCycleId);
    const orderedItems = items.slice(lastCycleIndex + 1).concat(items.slice(0, lastCycleIndex + 1));
    // Now find the first enabled item.
    const matchingItems = this.getEnabledItems(orderedItems);
    if (matchingItems.length > 0) {
      this.context.setLastCycleId(this.activeNode.id, matchingItems[0].id);
      [this.activeNode] = matchingItems;
      return true;
    }
    return false;
  }

  /**
   * Moves on from a node that has finished: a statement or effect that was
   * left, or a collection that had no enabled item to enter.
   *
   * The first of these that applies decides where the dialogue goes:
   *
   * 1. The node's own `then`.
   * 2. If its parent is a sequence, the next enabled sibling after it.
   * 3. Otherwise the parent is finished too, and the same rules apply to it.
   *
   * A parent is never entered again, so a 'first', 'random' or 'cycle' picks
   * only once per visit. A response's `then` takes precedence over all of
   * this, and is handled by nextWithResponse.
   *
   * checkCyclesInDialogue (dialogue-validation-cycles.js) mirrors these rules
   * statically. Keep the two in step.
   *
   * @private
   * @param {Object} node
   * @returns {boolean} true if a next node was found, false if the dialogue
   *  has nowhere left to go.
   */
  continueAfter(node) {
    let current = node;
    while (current) {
      if (current.then) {
        this.goTo(current.then);
        return true;
      }
      const { parent } = current;
      if (parent && parent.type === 'sequence') {
        // Located in the full item list, not the enabled one: the node may
        // have disabled itself while it played (e.g. `cond: ^seen` with
        // `set: seen`), and it still has to be found to know what follows it.
        const index = parent.items.indexOf(current);
        const [nextSibling] = this.getEnabledItems(parent.items.slice(index + 1));
        if (nextSibling) {
          this.activeNode = nextSibling;
          return true;
        }
      }
      current = parent;
    }
    return false;
  }
}

module.exports = DialogueIterator;
