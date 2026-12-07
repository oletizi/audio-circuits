/**
 * Reference designators for the h7 Seed bench board (h7 Seed prototype plan, Task 10): prefixed component id ->
 * designator, one numbering across every page, so a reference names one part on the whole board (as the
 * h7-pedal's `DESIGNATORS`, circuits/h7-platform/pedal-board.ts). The Seed sockets are J1 and J2; then each block
 * in the board's page order. The letter follows the part: J connectors, jacks and headers; K relays; Q MOSFETs;
 * U ICs, op-amps and regulators; SW switches; D diodes and LEDs; RV pots and trimmers; R resistors; C capacitors.
 *
 * Written out once and committed, never regenerated: a designator is a fact about the drawn board, and renumbering
 * when a part is added would move every reference after it. tests/circuits/h7-seed-bench.test.ts holds that
 * every component has exactly one, that none repeats, and that each letter matches its part.
 *
 * THE BENCH BOARD (bench plan Task 3, CR-BENCH-JUNCTION-IDS): the junctions are J22-J37 in page order, after the fork's
 * last designator J21. Every part the bench keeps keeps its fork designator, and the designators of the parts that left
 * the board are retired, never reused: J3-J7, J12-J18, RV5-RV10 and SW1-SW8. tests/circuits/h7-seed-bench-junctions.test.ts
 * holds this against the fork's map (tests/fixtures/h7-seed-bench/fork-point/designators.json).
 */
export const DESIGNATORS: Readonly<Record<string, string>> = {
  // seed
  seed_j_seed_a: "J1", seed_j_seed_b: "J2",
  // power
  power_jn_9v: "J22", power_d_mod: "D1", power_d_9v: "D2", power_c_vin: "C1", power_c_vin_hf: "C2", power_u_3v3: "U1",
  power_c_3v3_hf: "C3", power_c_3v3_bulk: "C4", power_r_link_coil: "R1", power_r_link_led: "R2",
  power_r_link_midi: "R3", power_r_link_pu: "R4", power_u_va: "U2", power_c_va_out: "C5", power_r_va_load: "R5",
  power_r_vmid_top: "R6", power_r_vmid_bottom: "R7", power_c_vmid: "C6", power_r_vmid_in: "R8", power_u_vmid: "U3",
  power_c_vmid_hf: "C7", power_c_vmid_bulk: "C8",
  // bypass
  bypass_jn_in_l: "J23", bypass_jn_in_r: "J24", bypass_jn_out_l: "J25", bypass_jn_out_r: "J26", bypass_k_byp_in: "K1",
  bypass_k_byp_out: "K2", bypass_q_byp: "Q1", bypass_r_relay_en: "R9", bypass_r_bpd: "R10", bypass_d_bf_in: "D3",
  bypass_d_bz_in: "D4", bypass_d_bf_out: "D5", bypass_d_bz_out: "D6",
  // audio_in
  audio_in_r_rf_l: "R11", audio_in_c_rf_l: "C9", audio_in_r_pd_l: "R12", audio_in_c_in_l: "C10",
  audio_in_r_div_top_l: "R13", audio_in_c_div_top_l: "C11", audio_in_r_div_bot_l: "R14", audio_in_c_t_l: "C12",
  audio_in_sel_in_l: "J8", audio_in_r_cbias_l: "R15", audio_in_r_lin_l: "R16", audio_in_r_lf_l: "R17",
  audio_in_rv_lvl_l: "RV1", audio_in_r_s_l: "R18", audio_in_c_seed_l: "C13", audio_in_r_seed_bleed_l: "R19",
  audio_in_r_rf_r: "R20", audio_in_c_rf_r: "C14", audio_in_r_pd_r: "R21", audio_in_c_in_r: "C15",
  audio_in_r_div_top_r: "R22", audio_in_c_div_top_r: "C16", audio_in_r_div_bot_r: "R23", audio_in_c_t_r: "C17",
  audio_in_sel_in_r: "J9", audio_in_r_cbias_r: "R24", audio_in_r_lin_r: "R25", audio_in_r_lf_r: "R26",
  audio_in_rv_lvl_r: "RV2", audio_in_r_s_r: "R27", audio_in_c_seed_r: "C18", audio_in_r_seed_bleed_r: "R28",
  audio_in_u_in: "U4", audio_in_c_uin_hf: "C19", audio_in_c_uin_bulk: "C20", audio_in_u_lvl: "U5",
  audio_in_c_ulvl_hf: "C21", audio_in_c_ulvl_bulk: "C22",
  // audio_out
  audio_out_c_so_l: "C23", audio_out_r_so_bleed_l: "R29", audio_out_r_olin_l: "R30", audio_out_r_olf_l: "R31",
  audio_out_rv_olvl_l: "RV3", audio_out_sel_out_l: "J10", audio_out_r_cobias_l: "R32", audio_out_r_obias_l: "R33",
  audio_out_c_oin_l: "C24", audio_out_r_ocbias_l: "R34", audio_out_r_s_l: "R35", audio_out_c_o_l: "C25",
  audio_out_c_dc_l: "C26", audio_out_r_b_l: "R36", audio_out_c_so_r: "C27", audio_out_r_so_bleed_r: "R37",
  audio_out_r_olin_r: "R38", audio_out_r_olf_r: "R39", audio_out_rv_olvl_r: "RV4", audio_out_sel_out_r: "J11",
  audio_out_r_cobias_r: "R40", audio_out_r_obias_r: "R41", audio_out_c_oin_r: "C28", audio_out_r_ocbias_r: "R42",
  audio_out_r_s_r: "R43", audio_out_c_o_r: "C29", audio_out_c_dc_r: "C30", audio_out_r_b_r: "R44",
  audio_out_u_olvl: "U6", audio_out_c_uolvl_hf: "C31", audio_out_c_uolvl_bulk: "C32", audio_out_u_ocom: "U7",
  audio_out_c_uocom_hf: "C33", audio_out_c_uocom_bulk: "C34", audio_out_r_vbo_top: "R45", audio_out_r_vbo_bot: "R46",
  audio_out_c_vbo: "C35",
  // codec
  codec_u_codec: "U8", codec_c_vcc_hf: "C36", codec_c_vcc_bulk: "C37", codec_c_vdd_hf: "C38", codec_c_vdd_bulk: "C39",
  codec_c_vcom_hf: "C40", codec_c_vcom_bulk: "C41", codec_r_mode: "R47", codec_r_fmt: "R48", codec_r_demp: "R49",
  codec_r_bck: "R50", codec_r_lrck: "R51", codec_r_dout: "R52",
  // codec_sup
  codec_sup_u_cvdd: "U9", codec_sup_c_cvddin: "C42", codec_sup_c_cvddout: "C43", codec_sup_d_cvcl: "D7",
  codec_sup_r_cbld: "R53", codec_sup_u_xo: "U10", codec_sup_c_xo: "C44", codec_sup_u_crst: "U11",
  codec_sup_c_crst: "C45", codec_sup_r_crst: "R54", codec_sup_q_pfr: "Q2",
  // sai_iso
  sai_iso_u_iso_m: "U12", sai_iso_r_bias_dout: "R55", sai_iso_r_bias_lrck: "R56", sai_iso_r_bias_bck: "R57",
  sai_iso_r_iso_dout: "R58", sai_iso_r_iso_lrck: "R59", sai_iso_r_iso_bck: "R60", sai_iso_u_iso_c: "U13",
  sai_iso_r_bias_din: "R61", sai_iso_c_iso_m: "C46", sai_iso_c_iso_c: "C47",
  // adc_drv
  adc_drv_c_ac_l: "C48", adc_drv_r_in_l: "R62", adc_drv_r_fa_l: "R63", adc_drv_c_fa_l: "C49",
  adc_drv_r_vbias_top_l: "R64", adc_drv_r_vbias_bot_l: "R65", adc_drv_c_vbias_l: "C50", adc_drv_r_o_l: "R66",
  adc_drv_c_vin_l: "C51", adc_drv_c_ac_r: "C52", adc_drv_r_in_r: "R67", adc_drv_r_fa_r: "R68", adc_drv_c_fa_r: "C53",
  adc_drv_r_vbias_top_r: "R69", adc_drv_r_vbias_bot_r: "R70", adc_drv_c_vbias_r: "C54", adc_drv_r_o_r: "R71",
  adc_drv_c_vin_r: "C55", adc_drv_u_adc: "U14", adc_drv_c_uadc_hf: "C56", adc_drv_c_uadc_bulk: "C57",
  // supply
  supply_u_ldo: "U15", supply_r_ldot: "R72", supply_r_ldob: "R73", supply_c_lin: "C58", supply_c_lout: "C59",
  supply_c_nr: "C60", supply_c_ff: "C61", supply_r_5va: "R74",
  // diff
  diff_c_ap_l: "C62", diff_c_am_l: "C63", diff_r_d1_l: "R75", diff_r_d2_l: "R76", diff_r_fo_l: "R77",
  diff_c_fo_l: "C64", diff_r_go_l: "R78", diff_c_go_l: "C65", diff_c_ap_r: "C66", diff_c_am_r: "C67",
  diff_r_d1_r: "R79", diff_r_d2_r: "R80", diff_r_fo_r: "R81", diff_c_fo_r: "C68", diff_r_go_r: "R82",
  diff_c_go_r: "C69", diff_u_out: "U16", diff_c_uout_hf: "C70", diff_c_uout_bulk: "C71",
  // panel
  panel_jn_pos1: "J27", panel_jn_pos2: "J28", panel_jn_pos3: "J29", panel_jn_pos4: "J30", panel_jn_pos5: "J31",
  panel_jn_pos6: "J32", panel_jn_fsw1: "J33", panel_jn_fsw2: "J34", panel_r_pu1: "R83", panel_r_btn1: "R84",
  panel_r_pos1: "R85", panel_c_pos1: "C72", panel_r_pu2: "R86", panel_r_btn2: "R87", panel_r_pos2: "R88",
  panel_c_pos2: "C73", panel_r_pu3: "R89", panel_r_btn3: "R90", panel_r_pos3: "R91", panel_c_pos3: "C74",
  panel_r_pu4: "R92", panel_r_btn4: "R93", panel_r_pos4: "R94", panel_c_pos4: "C75", panel_r_pu5: "R95",
  panel_r_btn5: "R96", panel_r_pos5: "R97", panel_c_pos5: "C76", panel_r_pu6: "R98", panel_r_btn6: "R99",
  panel_r_pos6: "R100", panel_c_pos6: "C77", panel_r_fsw_pu1: "R101", panel_c_fsw1: "C78", panel_r_fsw1: "R102",
  panel_r_fsw_pu2: "R103", panel_c_fsw2: "C79", panel_r_fsw2: "R104", panel_led1: "D8", panel_r_led1: "R105",
  panel_q_led1: "Q3", panel_r_led1_g: "R106", panel_r_led1_pd: "R107", panel_led2: "D9", panel_r_led2: "R108",
  panel_q_led2: "Q4", panel_r_led2_g: "R109", panel_r_led2_pd: "R110",
  // io
  io_jn_exp: "J35", io_jn_midi_out: "J36", io_jn_midi_in: "J37", io_d_refblk: "D10", io_d_rclamp: "D11",
  io_r_ref: "R111", io_c_ring: "C80", io_r_tip: "R112", io_c_tip: "C81", io_r_tip_pd: "R113", io_r_expin: "R114",
  io_u_exp: "U17", io_c_exp: "C82", io_r_exp_out: "R115", io_c_exp_out: "C83", io_r_det: "R116", io_r_det_pd: "R117",
  io_r_hwrev_top: "R118", io_r_hwrev_bottom: "R119", io_c_hwrev: "C84", io_u_mididrv: "U18", io_c_mididrv: "C85",
  io_r_txs: "R120", io_r_txpu: "R121", io_q_midi: "Q5", io_r_mgp: "R122", io_r_ra1: "R123", io_r_ra2: "R124",
  io_r_ra3: "R125", io_r_ra4: "R126", io_r_rc: "R127", io_r_rb: "R128", io_u_midiin: "U19", io_d_midiin: "D12",
  io_r_rd: "R129", io_c_midiin: "C86", io_j_usb: "J19", io_r_cc1: "R130", io_r_cc2: "R131", io_r_shld: "R132",
  io_c_shld: "C87", io_usb_links: "J20", io_r_vbus_top: "R133", io_r_vbus_bot: "R134", io_c_vbus_sense: "C88",
  io_j_spare: "J21",
  // test pads (bench plan Task 4, CR-BENCH-TEST-POINTS): TP1 upward in page order, per block the rails, the stage outputs, then the ground loops
  power_tp_3v3_pu: "TP1", power_tp_va_proto: "TP2", power_tp_vin_9v: "TP3",
  power_tp_vin_mod: "TP4", power_tp_v_coil: "TP5", power_tp_v_led: "TP6",
  power_tp_v_midi: "TP7", power_tp_3v3_proto: "TP8", power_tp_u_vmid_a: "TP9",
  power_tp_gnd1: "TP10", power_tp_gnd2: "TP11", power_tp_gnd3: "TP12",
  power_tp_gnd4: "TP13", seed_tp_3v3_d: "TP14", seed_tp_vref_a: "TP15",
  audio_in_tp_u_in_a: "TP16", audio_in_tp_u_in_b: "TP17", audio_in_tp_u_lvl_a: "TP18",
  audio_in_tp_u_lvl_b: "TP19", audio_out_tp_u_olvl_a: "TP20", audio_out_tp_u_olvl_b: "TP21",
  audio_out_tp_u_ocom_a: "TP22", audio_out_tp_u_ocom_b: "TP23", codec_sup_tp_3v3_codec: "TP24",
  adc_drv_tp_u_adc_a: "TP25", adc_drv_tp_u_adc_b: "TP26", supply_tp_5v_a: "TP27",
  supply_tp_5v_a_codec: "TP28", diff_tp_u_out_a: "TP29", diff_tp_u_out_b: "TP30",
}
