# Dialogues

Dialogues describe interactive conversations between the player and NPCs.

The schema is defined in [dialogues.schema.json](../specs/dialogue.schema.json).

## Dialogue format

Example:

```json
{
  "id": "dialogue_id",
  "items": [
  ]
}
```

A dialogue has two properties:

- **id**: (string) The dialogue's id.
- **items**: (array) An array of node objects.

## Nodes

A dialogue is composed of nodes. Nodes can have different types:

- **statement**: A statement is a node that displays a text and can have responses.
- **effect**: An effect node is a node that performs an effect and displays no text.
- **random**: A random node is a node that randomly picks one of its items.
- **cycle**: A cycle node is a node that picks the next of its items, in order and starting with 
    the first, when becomes active.
- **sequence**: A sequence node is a node that goes through its items in order.
- **first**: A first node is a node that continues to its first valid item.

When playing a dialogue, there's one active node. When a node finishes, the dialogue moves on to
another node, or ends if there is none to move on to (see [Transitions](#transitions)).

The dialogue starts at the first of its top-level `items` whose `cond` is true (or that has no
`cond`). The other top-level nodes are only reached through a `then`.

All nodes have these properties:

- `id`: (string) The node's id. If it's not set, it's generated automatically.
- `type`: (string, default: 'statement') The node's type. Can be 'statement', 'effect', 'random', 
     'cycle', 'sequence', or 'first'. A node with an `effect` property and no `type` is an 'effect'.
- `cond` (string, optional): A logical expression (see below).
- `set` (string | array, optional): One or more flags that are set when the node becomes active.
- `then` (string, optional): The ID of the node to transition to when this one finishes (see
    [Transitions](#transitions)).

A node can only become active if its `cond` is true. When it becomes active, it
sets all of its `set` flags.

`cond` is only checked when a node is picked by its parent. A `then` jumps to its target without
checking the target's `cond`.

### Transitions

A statement or effect node finishes when the player moves past it. A collection node finishes when
the child it transitioned to finishes (for a `sequence`, when the last of them does), or right away
if none of its children can become active.

When a node finishes, the dialogue goes to the first of these that applies:

1. The node in the `then` of the response the player selected, if the node has responses.
2. The node in its own `then`.
3. If its parent is a `sequence`, the next sibling after it whose `cond` is true.
4. Otherwise the parent has finished as well, and rules 2 to 4 are applied to the parent.

If the top level is reached and nothing applied, the dialogue ends.

A parent is never run again by rule 4: a `first`, `random` or `cycle` node picks one child per
visit, and once that child finishes the dialogue continues from wherever the parent itself would.

For example, in this dialogue the player answers both questions and then sees "Thank you!", because
each question continues to its next sibling. After that the `sequence` has no children left, so its
own `then` is followed:

```yaml
- type: sequence
  then: goodbye
  items:
    - text: How old are you?
      responses:
        - text: Under 30
        - text: 30 or older
    - text: Do you live nearby?
      responses:
        - text: "Yes"
        - text: "No"
    - text: Thank you!
- id: goodbye
  text: Goodbye!
```

A response with a `then` leaves the sequence instead. The same two questions placed directly at the
top level, rather than inside a `sequence`, would end the dialogue after the first answer, since a
top-level node has no parent to continue through.

### Statement nodes

Example:

```json
{
  "id": "node_id",
  "type": "statement",
  "cond": "flag1 | (^flag2 & flag3)",
  "text": "Dialogue text",
  "class": ["aClass", "anotherClass"],
  "set": ["flag3", "flag4"],
  "responses": [
    {
      "cond": ["flag5", "flag6"],
      "text": "Response text",
      "class": ["aClass", "anotherClass"],
      "set": ["flag7", "flag8"],
      "thenText": "Text to display after selecting this response",
      "then": "node_id"
    }
  ],
  "then": "node_id"
}
```

Statement nodes have these properties:

- `text` (string | object, required): The text to display.
- `class` (string | array, optional): One or more classes that are set when the text is displayed.
- `responses` (array, optional): An array of response objects.
- `then` (string, optional): The ID of the next node to transition to.

If the statement node has `responses`, they player will have to pick one of them to continue.

Where the dialogue goes next is described in [Transitions](#transitions): the selected response's
`then`, then the statement's own `then`, then whatever follows the statement through its parent.
This is the same whether or not the statement has responses.

#### Responses

A response object has these properties:

- `cond` (string, optional): A logical expression (see below).
- `text` (string | object, required): The text to display.
- `class` (string | array, optional): One or more classes that are set when the response is displayed.
- `set` (string | array, optional): One or more flags that are set when the response is selected.
- `thenText` (string | object, optional): A text that will be displayed after the response is selected.
- `thenClass` (string | array, optional): One or more classes that are set when the `thenText` is displayed.
- `then` (string, optional): The ID of the next node to transition to.

The player is offered all responses that have a `cond` that is true, up to the maximum number.

The player can select only one response, which will set all of its `set` flags.

If the response has a `then` property, the dialogue will transition to the node specified in it, or
display the text as if it were a statement node with no properties other than `text`.

### Effect nodes

Effect nodes are nodes that perform an effect when they become active. They don't display any text.

Example:

```json
{
    "id": "node_id",
    "type": "effect",
    "cond": "flag1 | (^flag2 & flag3)",
    "effect": {
        "type": "effect_type",
        "options": {
            "option1": "value1",
            "option2": "value2"
        }
    },
    "set": ["flag3", "flag4"],
    "then": "node_id"
}
```

They have these properties:

- `effect` (string | object, optional): An effect to perform when the node becomes active (see below).
- `then` (string, optional): The ID of the next node to transition to.

#### Effects

Effects are performed when the node becomes active. They can be used to make all types of visual 
changes to the game. Dialogues don't specify the possible effects, they're offered by the 
game engine and made available to the dialogue interpreter as a sort of runtime environment.

An effect object has these properties:

- `type` (string, required): The type of effect to perform.
- `options` (object, optional): Named arguments for the effect.
- `phase` (string, optional): The phase of the effect to perform. Can be 'start', 'end', or 'all'.

The `phase` property indicates whether to begin and end the effect (`all`) with no nodes in between,
or to `start` the effect ending it after, when a second effect node with the same type and `end` 
in the `phase` property is found.

It might be possible to have more than one effect active at the same time, but only one of each type
can be started. If a second effect node with the same type is found, the first one is terminated
unceremoniously.

##### The Image effect

The image effect displays an image on the screen. The image can be shown between dialogue nodes,
or using separate `start` and `end` phases it can remain on screen throughout a portion of the 
dialogue.

The image effect allows these options:

- `src` (string|object, required): The image to display. Can be a filename string, 
  or an object with language codes as keys and filenames as values. The image will be searched
  in the path specified in the `game.storylineImagePaths` config key.
- `enterAnimationDuration` (number, optional, default: 1000): The duration of the enter animation 
    in milliseconds.
- `exitAnimationDuration` (number, optional, default: 1000): The duration of the exit animation
    in milliseconds.
- `displayDuration` (number, optional, default: 3000): How long the image will be displayed once 
    it entered, in milliseconds.
- `size` (string, optional, default: 'full'): The size of the image on screen. Can be `full` or 
    `dialogue`. choosing `dialogue` sizes the image so it fits between the top and bottom dialogue 
    boxes.

##### The Pan-N-Zoom effect

The pan-n-zoom effect moves the camera to a specific position and zoom level, and then resets it
to the original values. The effect can be done in a single node, or in two nodes, one for the initial
move and one for the reset, by using separate `start` and `end` phases.

The pan-n-zoom effect allows these options:

- `target` (string|object, required): The target to focus on. Can be a string with the target's ID,
    or an object with a set of coordinates in `{x, y}` format.
- `targetType` (string, optional, default: 'npc'): The type of target, in case it's a string. 
    Can be `npc` or `scenery`.
- `targetOffset` (object, optional, default: `{x: 0, y: 0}`): An offset to apply to the target's 
    position.
- `zoom` (number, optional, default: 0.75): The zoom level to apply.
- `maxSpeed` (number, optional, default: 1): The maximum speed of the camera.
- `minSpeed` (number, optional, default: 0.1): The minimum speed of the camera.
- `accelerationFactor` (number, optional, default: 0.01): The acceleration factor of the camera.
- `slowDownDistance` (number, optional, default: 400): The distance at which the camera starts to 
    slow down.
- `displayDuration` (number, optional, default: 3000): How long the camera will stay in the final 
    position, in milliseconds, at the end of the start phase.
- `displayEndDuration` (number, optional, default: 0): How long the camera will stay in the final
    position, in milliseconds, at the beginning of the end phase.

### Collection nodes

Collection nodes are those that have child nodes. Collection nodes transition to one of their
children depending on their specific type.

Children are specified through the `items` property.

- `items` (array, required): An array of node objects.
- `then` (string, optional): The ID of the node to transition to once the collection has finished.

Collection nodes only consider children with a `cond` property that is true (or no `cond`) when
deciding which one to transition to. If none of them qualifies, the collection is skipped: it
finishes right away, as described in [Transitions](#transitions).

A collection's `then` is only followed when the dialogue comes back to the collection. A child that
has a `then` of its own leaves the collection, and the collection's `then` is not used.

their behavior is defined by their type:

- `sequence`: Go through all of their children in order. Each child's `cond` is checked when its
    turn comes, so a flag set by an earlier child can enable or disable a later one.
- `first`: Transitions to the first child whose `cond` is true.
- `random`: Randomly pick one of their children and transition to it.
- `cycle`: Each time a `cycle` node becomes active, it picks the next of its children in order
    (starting with the first, on the first activation). When all children have been picked, it 
    starts again.

## i18n

Any time a text is specified (`text` or `thenText` properties), there are two options:

- Using a string
- Using multiple strings, one per language

Multilingual strings are specified as objects, where the keys are language codes and the values are
the strings in that language.

```
{
  "text": {
    "en": "Hello!",
    "es": "¡Hola!"
    "de": "Hallo!"
  }
}
```

## Expressions

Expressions are used in `cond` properties. They can be used to check for one or more flags.

The following operators are supported:

- `&`: Logical AND
- `|`: Logical OR
- `^`: Logical NOT
- `=`: Equals
- `!=`: Not equals
- `<`: Less than
- `<=`: Less than or equal to
- `>`: Greater than
- `>=`: Greater than or equal to

The following functions are supported:

- `COUNT("prefix")`: Returns the number of flags (which are set, i.e. > 0) that start with `prefix`. 
  The prefix must be entered within quotes.

Parentheses can be used to group expressions.

Example:

```
flag1 | (^flag2 & flag3)
```

It's also possible to check flags used as counters

```
counter1 >= 3 | counter2 >= 2
```

## Flags

Flags are used to keep track of the player's progress. They can be used in `cond` and `set` properties.

In `cond` properties, flags can only be read. In `set` properties, flags's values can be changed 
in different ways:

- `flag`: If the flag is not set, it's set to 1. Otherwise, its value is not changed.
- `flag = 3`: Sets the flag to 3.
- `flag += n`: Adds n to the flag's value (where n is an integer literal).
- `flag -= n`: Subtracts n from the flag's value (where n is an integer literal).

The value of a flag can never be lower than 0 or higher than 999.

## Restrictions

### IDs must be unique

Node IDs, and the ID of the dialogue itself, must be unique within a dialogue.

### Cycles are forbidden

A dialogue can't have cycles. That is, there cannot be a path from a node back to itself, whether
through `then` properties or through the implicit steps described in [Transitions](#transitions)
(the next sibling in a `sequence`, or continuing through a parent). Even though cycles could be
designed in a way that avoids infinite loops, they are not allowed because the risk of having one by
mistake is too high.

Conditions are not evaluated for this check. A path counts even if a `cond` would always prevent it
in practice, and a sibling with a `cond` is assumed to be skippable.
