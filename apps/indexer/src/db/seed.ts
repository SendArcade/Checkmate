import { db, client } from './client';
// import { pieceTypes, gameStatusTypes } from './schema';

async function main() {
  console.log('Seeding database...');
  
  try {
    // // Insert piece types
    // await db.insert(pieceTypes).values([
    //   { id: 0, name: 'empty', symbol: '.' },
    //   { id: 1, name: 'pawn', symbol: 'P', unicodeWhite: '♙', unicodeBlack: '♟' },
    //   { id: 2, name: 'rook', symbol: 'R', unicodeWhite: '♖', unicodeBlack: '♜' },
    //   { id: 3, name: 'knight', symbol: 'N', unicodeWhite: '♘', unicodeBlack: '♞' },
    //   { id: 4, name: 'bishop', symbol: 'B', unicodeWhite: '♗', unicodeBlack: '♝' },
    //   { id: 5, name: 'queen', symbol: 'Q', unicodeWhite: '♕', unicodeBlack: '♛' },
    //   { id: 6, name: 'king', symbol: 'K', unicodeWhite: '♔', unicodeBlack: '♚' },
    // ]).onConflictDoNothing();
    
    // // Insert game status types
    // await db.insert(gameStatusTypes).values([
    //   { status: 'waiting_for_player', displayName: 'Waiting for Player', isActive: false, isFinal: false },
    //   { status: 'in_progress', displayName: 'In Progress', isActive: true, isFinal: false },
    //   { status: 'finished', displayName: 'Finished', isActive: false, isFinal: true },
    //   { status: 'cancelled', displayName: 'Cancelled', isActive: false, isFinal: true },
    //   { status: 'disputed', displayName: 'Disputed', isActive: false, isFinal: false },
    //   { status: 'timed_out', displayName: 'Timed Out', isActive: false, isFinal: true },
    // ]).onConflictDoNothing();
    
    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();