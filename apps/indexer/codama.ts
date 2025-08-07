import { rootNodeFromAnchor } from '@codama/nodes-from-anchor';
import { renderVisitor } from '@codama/renderers-js';
import { createFromRoot } from 'codama';
import { readFileSync } from 'fs';

const idl = JSON.parse(readFileSync('src/idl/chess.json', 'utf8'));
const node = rootNodeFromAnchor(idl);
const visitor = renderVisitor('./src/generated');
const codama = createFromRoot(node);

codama.accept(visitor);
