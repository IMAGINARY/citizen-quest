const { expect } = require('chai');
const Dialogue = require('../src/js/lib/model/dialogues/dialogue');
const { validateDialogue } = require('../src/js/lib/model/dialogues/dialogue-validation');
const cycleThenDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-then.dialogue.json');
const cycleResponseDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-response.dialogue.json');
const cycleSequenceDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-sequence.dialogue.json');
const cycleSelfDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-self.dialogue.json');
const cycleResponseSelfDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-response-self.dialogue.json');
const cycleRandomDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-random.dialogue.json');
const cycleNestedJumpDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-nested-jump.dialogue.json');
const cycleSkippedSiblingDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-skipped-sibling.dialogue.json');
const cycleCollectionThenDialogue = require('./fixtures/dialogues/invalid/invalid-cycle-collection-then.dialogue.json');
const noCyclePastUnconditionalSiblingDialogue = require('./fixtures/dialogues/sequences/no-cycle-past-unconditional-sibling.dialogue.json');
const duplicateIdDialogue = require('./fixtures/dialogues/invalid/invalid-duplicate-id.dialogue.json');
const invalidReferenceDialogue = require('./fixtures/dialogues/invalid/invalid-reference.dialogue.json');

describe('Dialogue validation', () => {
  describe('ids', () => {
    it('should detect duplicate ids', () => {
      const dialogue = Dialogue.fromJson(duplicateIdDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains duplicate node id');
    });

    it('should detect invalid references to other nodes', () => {
      const dialogue = Dialogue.fromJson(invalidReferenceDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains invalid reference');
    });
  });

  describe('cycles', () => {
    it('should detect cycles through \'then\' properties', () => {
      const dialogue = Dialogue.fromJson(cycleThenDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should detect cycles through \'then\' properties in responses', () => {
      const dialogue = Dialogue.fromJson(cycleResponseDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should detect cycles through sibling nodes in sequences', () => {
      const dialogue = Dialogue.fromJson(cycleSequenceDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should detect cycles if a node redirects to itself', () => {
      const dialogue = Dialogue.fromJson(cycleSelfDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should detect cycles if a node redirects to itself from a response', () => {
      const dialogue = Dialogue.fromJson(cycleResponseSelfDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should not detect cycles from sibling nodes with a parent that is not a sequence', () => {
      const dialogue = Dialogue.fromJson(cycleRandomDialogue);
      expect(() => validateDialogue(dialogue)).to.not.throw();
    });

    // The inner node has no sibling of its own: it gets back to the node that
    // jumped to it by continuing through its parents.
    it('should detect cycles that continue through the parents of a nested node', () => {
      const dialogue = Dialogue.fromJson(cycleNestedJumpDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should detect cycles that depend on a conditional sibling being skipped', () => {
      const dialogue = Dialogue.fromJson(cycleSkippedSiblingDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should detect cycles through the \'then\' property of a collection node', () => {
      const dialogue = Dialogue.fromJson(cycleCollectionThenDialogue);
      expect(() => validateDialogue(dialogue)).to.throw('Dialogue contains a cycle');
    });

    it('should not look for cycles past a sibling that can\'t be skipped', () => {
      const dialogue = Dialogue.fromJson(noCyclePastUnconditionalSiblingDialogue);
      expect(() => validateDialogue(dialogue)).to.not.throw();
    });
  });
});
