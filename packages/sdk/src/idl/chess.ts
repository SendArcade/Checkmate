/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/chess.json`.
 */
export type Chess = {
  "address": "FLZ9jU8NUe9hwdKTKoU7A6HmDqPvFP2dKL1jJgUDw1Sm",
  "metadata": {
    "name": "chess",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "acceptDraw",
      "discriminator": [
        5,
        12,
        23,
        213,
        201,
        27,
        117,
        193
      ],
      "accounts": [
        {
          "name": "player",
          "writable": true,
          "signer": true
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "magicProgram",
          "address": "Magic11111111111111111111111111111111111111"
        },
        {
          "name": "magicContext",
          "writable": true,
          "address": "MagicContext1111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "cancelGame",
      "discriminator": [
        121,
        194,
        154,
        118,
        103,
        235,
        149,
        52
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true
        },
        {
          "name": "integratorConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  116,
                  101,
                  103,
                  114,
                  97,
                  116,
                  111,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "integrator_config.integrator_id",
                "account": "integratorConfig"
              }
            ]
          }
        },
        {
          "name": "gameAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  103,
                  97,
                  109,
                  101,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "tokenVault",
          "writable": true
        },
        {
          "name": "playerTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "creator"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "claimWinnings",
      "discriminator": [
        161,
        215,
        24,
        59,
        14,
        236,
        242,
        221
      ],
      "accounts": [
        {
          "name": "claimer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "platformTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "platform_config.fee_vault",
                "account": "platformConfig"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "integratorConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  116,
                  101,
                  103,
                  114,
                  97,
                  116,
                  111,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "integrator_config.integrator_id",
                "account": "integratorConfig"
              }
            ]
          }
        },
        {
          "name": "integratorTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "integrator_config.fee_vault",
                "account": "integratorConfig"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "gameAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  103,
                  97,
                  109,
                  101,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "tokenVault",
          "writable": true
        },
        {
          "name": "playerTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "claimer"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "closeGame",
      "discriminator": [
        237,
        236,
        157,
        201,
        253,
        20,
        248,
        67
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "createGame",
      "discriminator": [
        124,
        69,
        75,
        66,
        184,
        220,
        72,
        206
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true
        },
        {
          "name": "integratorConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  116,
                  101,
                  103,
                  114,
                  97,
                  116,
                  111,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "integrator_config.integrator_id",
                "account": "integratorConfig"
              }
            ]
          }
        },
        {
          "name": "gameAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  103,
                  97,
                  109,
                  101,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "integrator_config.integrator_id",
                "account": "integratorConfig"
              },
              {
                "kind": "account",
                "path": "integrator_config.next_game_id",
                "account": "integratorConfig"
              }
            ]
          }
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "creatorTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "creator"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  111,
                  107,
                  101,
                  110,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "tokenMint"
              },
              {
                "kind": "account",
                "path": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "moveHistory",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  111,
                  118,
                  101,
                  95,
                  104,
                  105,
                  115,
                  116,
                  111,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "entryFee",
          "type": "u64"
        },
        {
          "name": "timeControl",
          "type": {
            "option": {
              "defined": {
                "name": "timeControl"
              }
            }
          }
        },
        {
          "name": "ratedGame",
          "type": "bool"
        },
        {
          "name": "allowDrawOffers",
          "type": "bool"
        }
      ]
    },
    {
      "name": "createPlatformConfig",
      "discriminator": [
        176,
        90,
        196,
        175,
        253,
        113,
        220,
        20
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "feeBasisPoints",
          "type": "u16"
        },
        {
          "name": "feeVault",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "forfeitGame",
      "discriminator": [
        177,
        19,
        148,
        121,
        144,
        34,
        8,
        74
      ],
      "accounts": [
        {
          "name": "player",
          "writable": true,
          "signer": true
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "magicProgram",
          "address": "Magic11111111111111111111111111111111111111"
        },
        {
          "name": "magicContext",
          "writable": true,
          "address": "MagicContext1111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "initializeIntegrator",
      "discriminator": [
        1,
        16,
        173,
        170,
        242,
        141,
        162,
        145
      ],
      "accounts": [
        {
          "name": "integrator",
          "writable": true,
          "signer": true
        },
        {
          "name": "integratorConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  116,
                  101,
                  103,
                  114,
                  97,
                  116,
                  111,
                  114
                ]
              },
              {
                "kind": "arg",
                "path": "integratorId"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "integratorId",
          "type": "pubkey"
        },
        {
          "name": "feeBasisPoints",
          "type": "u16"
        },
        {
          "name": "feeVault",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "joinGame",
      "discriminator": [
        107,
        112,
        18,
        38,
        56,
        173,
        60,
        128
      ],
      "accounts": [
        {
          "name": "joiner",
          "writable": true,
          "signer": true
        },
        {
          "name": "integratorConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  116,
                  101,
                  103,
                  114,
                  97,
                  116,
                  111,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "integrator_config.integrator_id",
                "account": "integratorConfig"
              }
            ]
          }
        },
        {
          "name": "gameAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  103,
                  97,
                  109,
                  101,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "bufferGameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  117,
                  102,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "gameAccount"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                213,
                6,
                1,
                77,
                148,
                107,
                163,
                220,
                10,
                135,
                103,
                71,
                129,
                255,
                235,
                118,
                209,
                227,
                63,
                154,
                11,
                158,
                152,
                6,
                97,
                136,
                68,
                41,
                123,
                144,
                123,
                38
              ]
            }
          }
        },
        {
          "name": "delegationRecordGameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  108,
                  101,
                  103,
                  97,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "gameAccount"
              }
            ],
            "program": {
              "kind": "account",
              "path": "delegationProgram"
            }
          }
        },
        {
          "name": "delegationMetadataGameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  108,
                  101,
                  103,
                  97,
                  116,
                  105,
                  111,
                  110,
                  45,
                  109,
                  101,
                  116,
                  97,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "gameAccount"
              }
            ],
            "program": {
              "kind": "account",
              "path": "delegationProgram"
            }
          }
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "tokenMint",
          "relations": [
            "gameAccount"
          ]
        },
        {
          "name": "tokenVault",
          "writable": true
        },
        {
          "name": "playerTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "joiner"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "bufferMoveHistory",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  117,
                  102,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "moveHistory"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                213,
                6,
                1,
                77,
                148,
                107,
                163,
                220,
                10,
                135,
                103,
                71,
                129,
                255,
                235,
                118,
                209,
                227,
                63,
                154,
                11,
                158,
                152,
                6,
                97,
                136,
                68,
                41,
                123,
                144,
                123,
                38
              ]
            }
          }
        },
        {
          "name": "delegationRecordMoveHistory",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  108,
                  101,
                  103,
                  97,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "moveHistory"
              }
            ],
            "program": {
              "kind": "account",
              "path": "delegationProgram"
            }
          }
        },
        {
          "name": "delegationMetadataMoveHistory",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  108,
                  101,
                  103,
                  97,
                  116,
                  105,
                  111,
                  110,
                  45,
                  109,
                  101,
                  116,
                  97,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "moveHistory"
              }
            ],
            "program": {
              "kind": "account",
              "path": "delegationProgram"
            }
          }
        },
        {
          "name": "moveHistory",
          "writable": true
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "ownerProgram",
          "address": "FLZ9jU8NUe9hwdKTKoU7A6HmDqPvFP2dKL1jJgUDw1Sm"
        },
        {
          "name": "delegationProgram",
          "address": "DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh"
        }
      ],
      "args": []
    },
    {
      "name": "makeMove",
      "discriminator": [
        78,
        77,
        152,
        203,
        222,
        211,
        208,
        233
      ],
      "accounts": [
        {
          "name": "player",
          "writable": true,
          "signer": true
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        },
        {
          "name": "moveHistory",
          "writable": true
        },
        {
          "name": "magicProgram",
          "address": "Magic11111111111111111111111111111111111111"
        },
        {
          "name": "magicContext",
          "writable": true,
          "address": "MagicContext1111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "fromSquare",
          "type": "u8"
        },
        {
          "name": "toSquare",
          "type": "u8"
        },
        {
          "name": "promotionPiece",
          "type": {
            "option": {
              "defined": {
                "name": "pieceType"
              }
            }
          }
        }
      ]
    },
    {
      "name": "offerDraw",
      "discriminator": [
        87,
        16,
        73,
        235,
        76,
        137,
        216,
        229
      ],
      "accounts": [
        {
          "name": "player",
          "writable": true,
          "signer": true
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "processUndelegation",
      "discriminator": [
        196,
        28,
        41,
        206,
        48,
        37,
        51,
        167
      ],
      "accounts": [
        {
          "name": "baseAccount",
          "writable": true
        },
        {
          "name": "buffer"
        },
        {
          "name": "payer",
          "writable": true
        },
        {
          "name": "systemProgram"
        }
      ],
      "args": [
        {
          "name": "accountSeeds",
          "type": {
            "vec": "bytes"
          }
        }
      ]
    },
    {
      "name": "rejectDraw",
      "discriminator": [
        4,
        235,
        93,
        116,
        121,
        86,
        139,
        29
      ],
      "accounts": [
        {
          "name": "player",
          "writable": true,
          "signer": true
        },
        {
          "name": "gameAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  104,
                  101,
                  115,
                  115,
                  95,
                  103,
                  97,
                  109,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "game_account.integrator_id",
                "account": "gameAccount"
              },
              {
                "kind": "account",
                "path": "game_account.game_id",
                "account": "gameAccount"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "updateIntegratorConfig",
      "discriminator": [
        108,
        35,
        130,
        58,
        254,
        18,
        167,
        4
      ],
      "accounts": [
        {
          "name": "integrator",
          "writable": true,
          "signer": true,
          "relations": [
            "integratorConfig"
          ]
        },
        {
          "name": "integratorConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  116,
                  101,
                  103,
                  114,
                  97,
                  116,
                  111,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "integrator_config.integrator_id",
                "account": "integratorConfig"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "feeBasisPoints",
          "type": {
            "option": "u16"
          }
        },
        {
          "name": "feeVault",
          "type": {
            "option": "pubkey"
          }
        }
      ]
    },
    {
      "name": "updatePlatformConfig",
      "discriminator": [
        195,
        60,
        76,
        129,
        146,
        45,
        67,
        143
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "feeBasisPoints",
          "type": {
            "option": "u16"
          }
        },
        {
          "name": "feeVault",
          "type": {
            "option": "pubkey"
          }
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "gameAccount",
      "discriminator": [
        168,
        26,
        58,
        96,
        13,
        208,
        230,
        188
      ]
    },
    {
      "name": "integratorConfig",
      "discriminator": [
        222,
        107,
        253,
        91,
        117,
        41,
        5,
        100
      ]
    },
    {
      "name": "moveHistory",
      "discriminator": [
        76,
        141,
        5,
        26,
        184,
        231,
        2,
        140
      ]
    },
    {
      "name": "platformConfig",
      "discriminator": [
        160,
        78,
        128,
        0,
        248,
        83,
        230,
        160
      ]
    }
  ],
  "events": [
    {
      "name": "playerClaimedEvent",
      "discriminator": [
        74,
        58,
        249,
        194,
        117,
        154,
        161,
        85
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidAdmin",
      "msg": "Invalid admin"
    },
    {
      "code": 6001,
      "name": "entryFeeTooHigh",
      "msg": "Entry fee is too high"
    },
    {
      "code": 6002,
      "name": "insufficientFunds",
      "msg": "Insufficient funds to create game"
    },
    {
      "code": 6003,
      "name": "gameNotWaiting",
      "msg": "Game is not in waiting state"
    },
    {
      "code": 6004,
      "name": "notGamePlayer",
      "msg": "Player is not part of this game"
    },
    {
      "code": 6005,
      "name": "gameNotActive",
      "msg": "Game is not active"
    },
    {
      "code": 6006,
      "name": "notPlayerTurn",
      "msg": "Not player's turn"
    },
    {
      "code": 6007,
      "name": "invalidMove",
      "msg": "Invalid move"
    },
    {
      "code": 6008,
      "name": "gameAlreadyFinished",
      "msg": "Game already finished"
    },
    {
      "code": 6009,
      "name": "playerAlreadyDeposited",
      "msg": "Player already deposited"
    },
    {
      "code": 6010,
      "name": "entryFeeRequired",
      "msg": "Entry fee required"
    },
    {
      "code": 6011,
      "name": "unauthorized",
      "msg": "Unauthorized action"
    },
    {
      "code": 6012,
      "name": "invalidGameState",
      "msg": "Invalid game state"
    },
    {
      "code": 6013,
      "name": "timeExpired",
      "msg": "Time limit exceeded"
    },
    {
      "code": 6014,
      "name": "invalidPromotion",
      "msg": "Invalid piece promotion"
    },
    {
      "code": 6015,
      "name": "kingInCheck",
      "msg": "King in check"
    },
    {
      "code": 6016,
      "name": "moveExposesKing",
      "msg": "Move would leave king in check"
    },
    {
      "code": 6017,
      "name": "noDrawOffer",
      "msg": "Draw offer not pending"
    },
    {
      "code": 6018,
      "name": "cannotOfferDraw",
      "msg": "Cannot offer draw"
    },
    {
      "code": 6019,
      "name": "cannotJoinOwnGame",
      "msg": "Cannot join your own game"
    },
    {
      "code": 6020,
      "name": "gameAlreadyFull",
      "msg": "Game is already full"
    },
    {
      "code": 6021,
      "name": "invalidSquare",
      "msg": "Invalid square"
    },
    {
      "code": 6022,
      "name": "noPieceAtSquare",
      "msg": "No piece at source square"
    },
    {
      "code": 6023,
      "name": "notYourPiece",
      "msg": "Not your piece"
    },
    {
      "code": 6024,
      "name": "promotionRequired",
      "msg": "Promotion required"
    },
    {
      "code": 6025,
      "name": "kingNotFound",
      "msg": "King not found"
    },
    {
      "code": 6026,
      "name": "gameNotFinished",
      "msg": "Game is not finished yet"
    },
    {
      "code": 6027,
      "name": "winningsAlreadyDistributed",
      "msg": "Winnings have already been distributed"
    },
    {
      "code": 6028,
      "name": "noFundsToDistribute",
      "msg": "No funds available to distribute"
    },
    {
      "code": 6029,
      "name": "noWinnerDetermined",
      "msg": "No winner has been determined"
    },
    {
      "code": 6030,
      "name": "invalidGameResult",
      "msg": "Invalid game result for distribution"
    },
    {
      "code": 6031,
      "name": "alreadyClaimed",
      "msg": "Player has already claimed winnings"
    },
    {
      "code": 6032,
      "name": "drawOffersNotAllowed",
      "msg": "Draw offers are not allowed in this game"
    },
    {
      "code": 6033,
      "name": "drawOfferAlreadyPending",
      "msg": "Draw offer already pending"
    },
    {
      "code": 6034,
      "name": "noDrawOfferPending",
      "msg": "No draw offer pending"
    },
    {
      "code": 6035,
      "name": "cannotAcceptOwnDrawOffer",
      "msg": "Cannot accept your own draw offer"
    },
    {
      "code": 6036,
      "name": "cannotRejectOwnDrawOffer",
      "msg": "Cannot reject your own draw offer"
    },
    {
      "code": 6037,
      "name": "notDrawOfferRecipient",
      "msg": "Only the player who didn't offer can accept/reject"
    },
    {
      "code": 6038,
      "name": "invalidPieceType",
      "msg": "Invalid piece type"
    },
    {
      "code": 6039,
      "name": "tooManyMoves",
      "msg": "Too many moves made in this game"
    }
  ],
  "types": [
    {
      "name": "castlingRights",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "whiteKingside",
            "type": "bool"
          },
          {
            "name": "whiteQueenside",
            "type": "bool"
          },
          {
            "name": "blackKingside",
            "type": "bool"
          },
          {
            "name": "blackQueenside",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "chessMove",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "fromSquare",
            "type": "u8"
          },
          {
            "name": "padding1",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "toSquare",
            "type": "u8"
          },
          {
            "name": "padding2",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "pieceMoved",
            "type": "u8"
          },
          {
            "name": "padding3",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "capturedPiece",
            "type": "u8"
          },
          {
            "name": "padding4",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "promotionPiece",
            "type": "u8"
          },
          {
            "name": "padding5",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "specialMove",
            "type": "u8"
          },
          {
            "name": "padding6",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "gameAccount",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "gameId",
            "type": "u64"
          },
          {
            "name": "integratorId",
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "playerWhite",
            "type": "pubkey"
          },
          {
            "name": "playerBlack",
            "type": {
              "option": "pubkey"
            }
          },
          {
            "name": "playerWhiteDeposited",
            "type": "bool"
          },
          {
            "name": "playerBlackDeposited",
            "type": "bool"
          },
          {
            "name": "gameStatus",
            "type": {
              "defined": {
                "name": "gameStatus"
              }
            }
          },
          {
            "name": "currentTurn",
            "type": {
              "defined": {
                "name": "playerColor"
              }
            }
          },
          {
            "name": "boardState",
            "type": {
              "array": [
                "u8",
                64
              ]
            }
          },
          {
            "name": "moveCount",
            "type": "u16"
          },
          {
            "name": "halfmoveClock",
            "type": "u8"
          },
          {
            "name": "fullmoveNumber",
            "type": "u16"
          },
          {
            "name": "castlingRights",
            "type": {
              "defined": {
                "name": "castlingRights"
              }
            }
          },
          {
            "name": "enPassantSquare",
            "type": {
              "option": "u8"
            }
          },
          {
            "name": "kingWhiteSquare",
            "type": "u8"
          },
          {
            "name": "kingBlackSquare",
            "type": "u8"
          },
          {
            "name": "lastMove",
            "type": {
              "option": {
                "defined": {
                  "name": "lastMove"
                }
              }
            }
          },
          {
            "name": "tokenMint",
            "type": "pubkey"
          },
          {
            "name": "tokenVault",
            "type": "pubkey"
          },
          {
            "name": "entryFee",
            "type": "u64"
          },
          {
            "name": "totalPrizePool",
            "type": "u64"
          },
          {
            "name": "winner",
            "type": {
              "option": "pubkey"
            }
          },
          {
            "name": "gameResult",
            "type": {
              "defined": {
                "name": "gameResult"
              }
            }
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "startedAt",
            "type": {
              "option": "i64"
            }
          },
          {
            "name": "lastMoveAt",
            "type": {
              "option": "i64"
            }
          },
          {
            "name": "finishedAt",
            "type": {
              "option": "i64"
            }
          },
          {
            "name": "moveTimeLimit",
            "type": {
              "option": "u32"
            }
          },
          {
            "name": "totalTimeLimitWhite",
            "type": {
              "option": "u32"
            }
          },
          {
            "name": "totalTimeLimitBlack",
            "type": {
              "option": "u32"
            }
          },
          {
            "name": "timeUsedWhite",
            "type": "u32"
          },
          {
            "name": "timeUsedBlack",
            "type": "u32"
          },
          {
            "name": "ratedGame",
            "type": "bool"
          },
          {
            "name": "allowDrawOffers",
            "type": "bool"
          },
          {
            "name": "drawOfferPending",
            "type": "bool"
          },
          {
            "name": "drawOfferedBy",
            "type": {
              "option": {
                "defined": {
                  "name": "playerColor"
                }
              }
            }
          },
          {
            "name": "drawOfferedAt",
            "type": {
              "option": "i64"
            }
          },
          {
            "name": "totalDeposited",
            "type": "u64"
          },
          {
            "name": "whiteDeposit",
            "type": "u64"
          },
          {
            "name": "blackDeposit",
            "type": "u64"
          },
          {
            "name": "isLocked",
            "type": "bool"
          },
          {
            "name": "whiteClaimed",
            "type": "bool"
          },
          {
            "name": "blackClaimed",
            "type": "bool"
          },
          {
            "name": "whiteClaimedAmount",
            "type": "u64"
          },
          {
            "name": "blackClaimedAmount",
            "type": "u64"
          },
          {
            "name": "distributionComplete",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "gameResult",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "none"
          },
          {
            "name": "checkmate"
          },
          {
            "name": "stalemate"
          },
          {
            "name": "resignation"
          },
          {
            "name": "timeOut"
          },
          {
            "name": "fiftyMoveRule"
          },
          {
            "name": "insufficientMaterial"
          },
          {
            "name": "threefoldRepetition"
          },
          {
            "name": "drawByAgreement"
          },
          {
            "name": "abandoned"
          }
        ]
      }
    },
    {
      "name": "gameStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "waitingForPlayer"
          },
          {
            "name": "inProgress"
          },
          {
            "name": "finished"
          },
          {
            "name": "cancelled"
          },
          {
            "name": "disputed"
          },
          {
            "name": "timedOut"
          }
        ]
      }
    },
    {
      "name": "integratorConfig",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "integratorId",
            "type": "pubkey"
          },
          {
            "name": "integrator",
            "type": "pubkey"
          },
          {
            "name": "feeBasisPoints",
            "type": "u16"
          },
          {
            "name": "feeVault",
            "type": "pubkey"
          },
          {
            "name": "totalGamesCreated",
            "type": "u64"
          },
          {
            "name": "activeGamesCount",
            "type": "u32"
          },
          {
            "name": "totalVolume",
            "type": "u64"
          },
          {
            "name": "platformFeesCollected",
            "type": "u64"
          },
          {
            "name": "nextGameId",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "lastMove",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "fromSquare",
            "type": "u8"
          },
          {
            "name": "toSquare",
            "type": "u8"
          },
          {
            "name": "pieceMoved",
            "type": "u8"
          },
          {
            "name": "capturedPiece",
            "type": {
              "option": "u8"
            }
          },
          {
            "name": "specialMove",
            "type": {
              "defined": {
                "name": "specialMove"
              }
            }
          }
        ]
      }
    },
    {
      "name": "moveHistory",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "gameAccount",
            "type": "pubkey"
          },
          {
            "name": "historyBump",
            "type": "u8"
          },
          {
            "name": "padding1",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "moveCount",
            "type": "u8"
          },
          {
            "name": "padding2",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "moves",
            "type": {
              "array": [
                {
                  "defined": {
                    "name": "chessMove"
                  }
                },
                50
              ]
            }
          }
        ]
      }
    },
    {
      "name": "pieceType",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "empty"
          },
          {
            "name": "pawn"
          },
          {
            "name": "rook"
          },
          {
            "name": "knight"
          },
          {
            "name": "bishop"
          },
          {
            "name": "queen"
          },
          {
            "name": "king"
          }
        ]
      }
    },
    {
      "name": "platformConfig",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "feeBasisPoints",
            "type": "u16"
          },
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "feeVault",
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "playerClaimedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "gameId",
            "type": "u64"
          },
          {
            "name": "player",
            "type": "pubkey"
          },
          {
            "name": "playerColor",
            "type": {
              "defined": {
                "name": "playerColor"
              }
            }
          },
          {
            "name": "amountClaimed",
            "type": "u64"
          },
          {
            "name": "platformFee",
            "type": "u64"
          },
          {
            "name": "integratorFee",
            "type": "u64"
          },
          {
            "name": "distributionComplete",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "playerColor",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "white"
          },
          {
            "name": "black"
          }
        ]
      }
    },
    {
      "name": "specialMove",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "none"
          },
          {
            "name": "castling"
          },
          {
            "name": "enPassant"
          },
          {
            "name": "promotion"
          }
        ]
      }
    },
    {
      "name": "timeControl",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "initialTime",
            "type": "u32"
          },
          {
            "name": "increment",
            "type": "u32"
          },
          {
            "name": "moveTimeLimit",
            "type": {
              "option": "u32"
            }
          }
        ]
      }
    }
  ]
};
