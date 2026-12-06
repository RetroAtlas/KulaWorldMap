"""The hand's placed rows of the sound call, its voices, its helpers and the moments of a level for the Japanese
release's map, in the shape `kula_map_hand.py` gives the table, gathered by `kula_map_hand_jp.py` with the table's other
rows. This disc's sound routines reach a record or a voice's entry through a pointer and an offset where the US adds the
index to at and loads at the absolute address, so most of their instructions stand here with other registers and other
offsets; the moments' calls are the US ones, but some set the volume before the call rather than in its delay slot, and
the fruit's and the pickups' cases look so alike that their windows stand at one another's places.
"""

PLACED = {
    # The loader.
    0x8004dbd8: (0x80050bfc, "a note word without the switch's bit stored as the record's note, at 22 off a0"),
    0x8004dbe4: (0x80050c04, "the sample note stored as its sample note at 24, in the delay slot of the jump past the other "
                             "path"),
    0x8004dbf8: (0x80050c08, "a word with the bit: the sample note stored as the note"),
    0x8004dc04: (0x80050c0c, "and the word's other bits as the sample note"),
    0x8004dc74: (0x80050c28, "the release's rate set in v0"),
    0x8004dc80: (0x80050c2c, "and stored at 54"),
    0x8004dc84: (0x80050c30, "the sustain level set in v0"),
    0x8004dc44: (0x80050c48, "the left side stored at full, at 8, once the sides and their modes are cleared"),
    0x8004dc48: (0x80050c4c, "and the right at 10"),
    0x8004dc9c: (0x80050c54, "the attack's mode stored at 36, from t3 where the US stores t4"),
    0x8004dca8: (0x80050c58, "the sustain's mode at 40, from t1"),
    0x8004dcb4: (0x80050c5c, "and the release's mode at 44"),
    0x8004dcc0: (0x80050c60, "the attack's rate cleared at 48"),
    0x8004dccc: (0x80050c64, "the decay's rate stored at 50, from t0"),
    0x8004dcd8: (0x80050c68, "and the sustain's rate at 52"),
    0x8004dce4: (0x80050c6c, "the sustain level stored at 56"),
    0x8004dcf0: (0x80050c70, "the first envelope word cleared at 58"),
    0x8004dcfc: (0x80050c74, "and the second at 60"),
    # The sound call.
    0x8004ddec: (0x80050d60, "the high half of the table's address, built in v0 and its low half added by an addiu, where "
                             "the US adds the index to at and loads at the low half"),
    0x8004ddf4: (0x80050d70, "the number's halfword loaded at nothing off the sum"),
    0x8004de08: (0x80050d84, "the branch past everything for a sample under nothing"),
    0x8004de0c: (0x80050d94, "the free mark set in a1 before the search, where the US sets it in a0 in the branch's delay "
                             "slot"),
    0x8004de30: (0x80050db0, "each voice's sample word read at 8 of its entry"),
    0x8004df0c: (0x80050e90, "the test of the fall-off, kept in t0 where the US keeps it in a2"),
    0x8004df28: (0x80050ea8, "the right side at the level, at 10 of the record"),
    0x8004df34: (0x80050eb0, "and the left at 8, in the delay slot of the jump to the key-on"),
    0x8004dfc4: (0x80050f40, "the swapped path's right side, in the delay slot of its jump"),
    0x8004e004: (0x80050f8c, "the share of the level added for the right side"),
    0x8004e044: (0x80050fbc, "and the left side stored at 8"),
    0x8004e064: (0x80050fdc, "the record's mask cleared at 4 of it, off the record's address in v1"),
    0x8004e074: (0x80050fe4, "and the voice's bit stored at nothing of it"),
    0x8004e0a4: (0x80051004, "the note lowered a semitone and stored at 22"),
    0x8004e0f0: (0x80051040, "and put back"),
    0x8004e150: (0x800510a0, "the tag stored at nothing of the voice's entry, off the entry's address in v0"),
    0x8004e15c: (0x800510a4, "the level at 4"),
    0x8004e168: (0x800510a8, "and the sample at 8"),
    # The follow and the fade.
    0x8004e2f4: (0x80051210, "the follow's test of each voice's tag against the one it is handed"),
    0x8004e344: (0x80051278, "the level the call kept, read at 4 of the voice's entry"),
    0x8004e3b0: (0x800512e4, "both sides at half the level where the fall-off is nothing"),
    0x8004e3fc: (0x80051328, "the right side halved, in a0 where the US has it in v0"),
    0x8004e434: (0x80051358, "and the left"),
    0x8004e464: (0x8005137c, "the mask of the two sides"),
    0x8004e474: (0x80051380, "and the call that sets them"),
    0x8004e658: (0x800514a4, "the fade's left side, read off the stack, stored as the right side at 10"),
    0x8004e664: (0x800514ac, "and its right as the left at 8, in the call's delay slot"),
    # The cuts and the reaper.
    0x8004e6b0: (0x80051a50, "the cut's test of each voice's tag"),
    0x8004e718: (0x80051a94, "and its key-off"),
    0x8004e74c: (0x80051ac0, "the key statuses the cut of the tagged voices reads"),
    0x8004e770: (0x80051ae4, "its pass over a voice that is off"),
    0x8004e788: (0x80051af4, "and over one whose tag is nothing"),
    0x8004e7a8: (0x80051b00, "and its key-off"),
    0x8004e804: (0x80051b44, "the key statuses the cut of every voice reads"),
    0x8004e828: (0x80051b64, "its pass over a voice that is off"),
    0x8004e848: (0x80051b6c, "and its key-off"),
    0x8004e1e8: (0x80051130, "the reaper's test for a voice that is off"),
    0x8004e214: (0x8005115c, "the status of a voice keyed off with its envelope on"),
    0x8004e218: (0x80051160, "and the test against it"),
    0x8004e230: (0x80051168, "the voice's sample word, read before anything frees it, where the US reads it back after"),
    0x8004e244: (0x80051180, "the right side cleared at 10 of the sample's record"),
    0x8004e250: (0x80051184, "and the left at 8"),
    0x8004e26c: (0x8005118c, "the call that sets them"),
    0x8004e268: (0x80051190, "with the mask of the two sides, stored in its delay slot"),
    0x8004e228: (0x80051194, "the voice's sample word freed after the silence"),
    0x8004e280: (0x800511a0, "the walk over the voices"),
    # The moments heard at the ball.
    0x80038848: (0x80038e08, "the invincibility pill's vector's low half added into a2, as on the US"),
    0x8003885c: (0x80038e0c, "its volume, set before the call where the US sets it in the call's delay slot"),
    0x80038858: (0x80038e14, "and the call, with the pill's word stored through the record in its delay slot"),
    0x800388ac: (0x80038e68, "the bouncy pill's vector's low half"),
    0x800388c0: (0x80038e6c, "its volume, set before the call"),
    0x800388bc: (0x80038e74, "and the call, the pill's word stored in its delay slot"),
    0x80038a50: (0x80039060, "the last key's vector's low half, as on the US"),
    0x80038a54: (0x80039064, "and its volume, before the exits' words are written"),
    0x80038b10: (0x80039124, "a gem's volume, in the delay slot of its call as on the US"),
    0x80038b54: (0x80039168, "a coin's number, after its effect's call"),
    0x80038c64: (0x80039278, "a fruit of type 43's number, after its effect's call"),
    0x80038d0c: (0x80039328, "the number of type 44"),
    0x80038db4: (0x800393d8, "of type 45"),
    0x80038e5c: (0x80039488, "of type 46"),
    0x80038f04: (0x80039538, "and of type 47"),
    0x8003b068: (0x8003b57c, "the spikes' vector's low half, before their call"),
    0x8003b1b4: (0x8003b688, "the moving spikes' vector's low half for a ball that stands, before their call"),
    0x8002dcc4: (0x8002dec8, "the marking hands the call the vector on its stack beside the call, where the US sets it "
                             "in a delay slot at the marking's first test"),
    # Fire and ice under the ball.
    0x80035e4c: (0x800361f8, "the load's clear of the ice's flag, 560 past the ball's record in s0, where the US stores "
                             "at the flag's own address"),
    0x8003aac4: (0x8003b030, "off ice the high half of the ball's record, in the delay slot of the branch on the ice's "
                             "word, where the US builds the flag's own address"),
    0x8003aac8: (0x8003b044, "and the record's address, the flag read 560 past it"),
    0x8003acf4: (0x8003b208, "on ice the record's high half again, in the delay slot of the branch on the ice's word"),
    # What moves, heard from where it stands.
    0x8002bc7c: (0x8002c150, "the view the spikes' cell is turned by, its address built into s5 once at the routine's "
                             "head where the US builds it on each path to the call"),
    0x8002bc80: (0x8002c154, "and its low half"),
    0x8002bc94: (0x8002c1d0, "the rise's shift of the cell's x up to its block's centre"),
    0x8002bcc4: (0x8002c1fc, "the rise's sound, 105, after the turn's call, before the jump to the translation's adds"),
    0x8002bd90: (0x8002c2d4, "the retraction's shift of the cell's x"),
    0x80034e58: (0x800353a4, "the view in play's address built into a0 before the index is added to it, where the US adds "
                             "the index to the high half in at"),
    0x80036660: (0x80036960, "the ball's position read off its record in s0, where the US reads it at its own address"),
    0x80036668: (0x80036964, "its travel"),
    0x80036680: (0x80036970, "and the two added"),
    0x80036694: (0x80036974, "the sum kept through gp"),
    0x800366d8: (0x800369d0, "and read back for the captivators' call"),
    0x80032ab8: (0x80032f84, "the x halfword the platforms' load hands their routine, read third into v0 on this disc, "
                             "after the y halfword and the fourth, where the US reads it first"),
    0x80032ac0: (0x80032f7c, "the y halfword, read first into a0"),
    0x80032abc: (0x80032f88, "and the z halfword, read last into v1"),
    0x8003c190: (0x8003c658, "the fast star's angle stored at 174 off its entry in a3, where the US stores it at its own "
                             "address off at"),
    0x8003c19c: (0x8003c65c, "its position read at 24 off the entry"),
    0x8003c1f4: (0x8003c69c, "and its angle read back"),
    0x8003cb18: (0x8003ce4c, "the wandering ball's branch past the call while it shakes, after the count's test and the "
                             "position's multiply on this disc"),
    0x8003cb54: (0x8003ce58, "its sound, 23, after the entry's index is loaded"),
    # The hall.
    0x8004e12c: (0x8005107c, "the voice's bit shifted from s3 in the delay slot of the send's call, where the US keeps the "
                             "1 in s2"),
    0x8004dab0: (0x80050b18, "the loader's reverb mode set in v0, ahead of the reset's own at another place"),
    0x8004dab8: (0x80050b1c, "and stored in the attributes through gp, where the US stores it at its own address off at"),
    0x8004dabc: (0x80050b20, "the depth set in v0"),
    0x8004dac4: (0x80050b24, "and stored on the left through gp"),
    0x8004dacc: (0x80050b28, "and on the right"),
    0x8004db08: (0x80050b4c, "the CD's reverb word cleared in the common attributes through gp"),
    0x8004db50: (0x80050b8c, "the mode read back through gp for the clear of its work area"),
    # The clock's last seconds.
    0x8003b4b0: (0x8003bb08, "the clock's high half for the clock's routine's store, as on the US"),
    0x80041470: (0x80041138, "the call's tag of nothing, set in the delay slot of the branch on the hundred's remainder, "
                             "where the US sets it in the delay slot of the jump"),
    # The game's end.
    0x80015e64: (0x80016388, "the line the word is drawn on stored at 10 off the sprite's address in s0, in the delay "
                             "slot of the call after its x is stored at 8, where the US stores it at its own address off "
                             "at"),
    0x80015f68: (0x8001e708, "the end screen's count's fall by 20 in the routine the load's draw calls second, where "
                             "a routine of the same shape the draw calls first lowers another word"),
    0x80015f70: (0x8001e710, "its test below nothing"),
    0x80015f78: (0x8001e718, "and its store of nothing"),
    0x80011480: (0x8001e5fc, "the fifth and last call of the routine the game loop calls just ahead of a level's start, "
                             "after the same four as on the US, this disc clearing a word through gp before the routine "
                             "returns"),
    0x800156d4: (0x8001e794, "the store of nothing to the end screen's count in the routine that call reaches, straight "
                             "after its store to the state as on the US"),
}
