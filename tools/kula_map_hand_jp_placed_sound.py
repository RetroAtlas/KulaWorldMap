"""The hand's placed rows of the sound call, its voices and its helpers for the Japanese release's map, in the shape
`kula_map_hand.py` gives the table, gathered by `kula_map_hand_jp.py` with the table's other rows. This disc's sound
routines reach a record or a voice's entry through a pointer and an offset where the US adds the index to at and loads at
the absolute address, so most of their instructions stand here with other registers and other offsets.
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
    0x8004dca8: (0x80050c58, "the sustain's at 40, from t1"),
    0x8004dcb4: (0x80050c5c, "and the release's at 44"),
    0x8004dcc0: (0x80050c60, "the attack's rate cleared at 48"),
    0x8004dccc: (0x80050c64, "the decay's rate stored at 50, from t0"),
    0x8004dcd8: (0x80050c68, "and the sustain's at 52"),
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
}
