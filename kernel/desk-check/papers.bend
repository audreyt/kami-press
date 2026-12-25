# Invented papers for the laws of the desk check. No real household is described here.
# The limits are round example numbers. Take your own from issues your readers liked, never from one issue alone.

import Base
import ./kernel.bend as K

def house() -> K.Limits:
  K.Limits{5n, 500n, 4n, 40n, 1n, 5n, 200n, 3n, 2n}

def a_log() -> K.Paper:
  K.Paper{K.Program{}, 2n, [K.Item{2n, K.Household{}, True{}, 90n, True{}}, K.Item{3n, K.Household{}, True{}, 70n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}, K.Item{1n, K.Program{}, True{}, 100n, True{}}], [K.Notice{120n, False{}, False{}}, K.Notice{150n, True{}, False{}}], 0n, 0n, 1n, 0n, Nil{}, Nil{}}

def an_edited_paper() -> K.Paper:
  K.Paper{K.Household{}, 2n, [K.Item{3n, K.Household{}, False{}, 80n, True{}}, K.Item{4n, K.Program{}, False{}, 150n, True{}}, K.Item{4n, K.Program{}, False{}, 120n, True{}}, K.Item{1n, K.Program{}, False{}, 130n, True{}}], [K.Notice{150n, True{}, True{}}], 0n, 0n, 0n, 0n, [K.Story{300n, 90n, 1n, 1n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def a_padded_page() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{3n, K.Household{}, False{}, 80n, True{}}, K.Item{4n, K.Program{}, False{}, 150n, True{}}, K.Item{4n, K.Program{}, False{}, 120n, True{}}, K.Item{1n, K.Program{}, False{}, 130n, True{}}], Nil{}, 0n, 0n, 0n, 1n, [K.Story{420n, 36n, 4n, 0n}], Nil{}}

def a_page_with_anothers_work() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{3n, K.Household{}, False{}, 80n, True{}}, K.Item{4n, K.Program{}, False{}, 150n, True{}}, K.Item{4n, K.Program{}, False{}, 120n, True{}}, K.Item{1n, K.Program{}, False{}, 130n, True{}}], Nil{}, 0n, 0n, 0n, 0n, [K.Story{180n, 60n, 1n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{1n, K.Moved{}}, K.Deed{1n, K.Spoke{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Moved{}}, K.Deed{1n, K.Spoke{}}, K.Deed{1n, K.Wrote{}}]}]}

def a_timetable() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{3n, K.Household{}, False{}, 80n, True{}}, K.Item{4n, K.Program{}, False{}, 150n, True{}}, K.Item{4n, K.Program{}, False{}, 120n, True{}}, K.Item{1n, K.Program{}, False{}, 130n, True{}}], Nil{}, 0n, 0n, 0n, 0n, [K.Story{300n, 80n, 1n, 8n}], Nil{}}

def quiet_day() -> K.Paper:
  K.Paper{K.Season{}, 0n, Nil{}, Nil{}, 0n, 0n, 0n, 0n, Nil{}, Nil{}}

def three_one() -> List<&2, K.Item>:
  [K.Item{2n, K.Household{}, True{}, 20n, True{}}, K.Item{2n, K.Household{}, True{}, 20n, True{}}, K.Item{2n, K.Household{}, True{}, 20n, True{}}, K.Item{2n, K.Household{}, False{}, 20n, True{}}, K.Item{2n, K.Household{}, True{}, 20n, True{}}]

def at_the_limits() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{205n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 2n}, K.Story{2000n, 0n, 0n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_character_past_its_sources() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{206n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 2n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_character_past_a_small_story() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{205n, 41n, 3n, 0n}, K.Story{201n, 1n, 0n, 2n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_day_named_once_more() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{200n, 1n, 0n, 2n}, K.Story{205n, 41n, 4n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_clock_time_more_in_a_story() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{205n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 3n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_unsupported_relation() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 1n, [K.Story{205n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 2n}, K.Story{2000n, 0n, 0n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_merge_told_as_writing() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{205n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 2n}, K.Story{2000n, 0n, 0n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Wrote{}, [K.Deed{2n, K.Merged{}}, K.Deed{1n, K.Wrote{}}]}]}

def one_branch_update_told_as_writing() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{205n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 2n}, K.Story{2000n, 0n, 0n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{1n, K.Wrote{}}, K.Deed{1n, K.Moved{}}, K.Deed{2n, K.Moved{}}]}, K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_proposal_told_as_writing() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{205n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 2n}, K.Story{2000n, 0n, 0n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{1n, K.Opened{}}, K.Deed{2n, K.Moved{}}]}, K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}]}

def one_deed_from_a_record_without_an_author() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, [K.Story{205n, 41n, 3n, 0n}, K.Story{200n, 1n, 0n, 2n}, K.Story{2000n, 0n, 0n, 0n}], [K.Telling{1n, K.Wrote{}, [K.Deed{2n, K.Wrote{}}, K.Deed{2n, K.Moved{}}, K.Deed{1n, K.Wrote{}}]}, K.Telling{2n, K.Merged{}, [K.Deed{2n, K.Merged{}}]}, K.Telling{1n, K.Opened{}, [K.Deed{1n, K.Wrote{}}]}, K.Telling{1n, K.Wrote{}, [K.Deed{0n, K.Wrote{}}]}]}

def one_program_more() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 0n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, Nil{}, Nil{}}

def one_character_more() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 497n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, Nil{}, Nil{}}

def one_clock_more() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{2n, K.Household{}, True{}, 20n, True{}}, K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, Nil{}, Nil{}}

def one_quoted_character_more() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{41n, False{}, False{}}], 1n, 0n, 0n, 0n, Nil{}, Nil{}}

def whole_text_without_a_sentence() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{200n, True{}, False{}}], 1n, 0n, 0n, 0n, Nil{}, Nil{}}

def one_repeat_more() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 2n, 0n, 0n, 0n, Nil{}, Nil{}}

def one_stray_photo() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 1n, 0n, 0n, Nil{}, Nil{}}

def one_bare_item() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}, K.Item{2n, K.Household{}, False{}, 20n, False{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, Nil{}, Nil{}}

def one_wrong_credit() -> K.Paper:
  K.Paper{K.Household{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 1n, 0n, Nil{}, Nil{}}

def a_program_leads() -> K.Paper:
  K.Paper{K.Program{}, 1n, [K.Item{1n, K.Program{}, True{}, 496n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, True{}, 1n, True{}}, K.Item{1n, K.Program{}, False{}, 1n, True{}}], [K.Notice{40n, False{}, False{}}, K.Notice{200n, True{}, True{}}], 1n, 0n, 0n, 0n, Nil{}, Nil{}}
