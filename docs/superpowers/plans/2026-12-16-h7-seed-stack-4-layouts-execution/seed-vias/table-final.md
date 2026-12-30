| seed | setting | vias | verdict / failing checks | route s (passes) | closing s | GND pour B.Cu mm2 / islands |
|---|---|---|---|---|---|---|
| 1 | vc1500 | 40 | pass | 696.0 | 176.0 | 3771.4/2 |
| 3 | vc1500 | 40 | pass | 279.0 | 11.0 | 3708.1/4 |
| 5 | vc1500 | 33 | pass | 106.0 | 5.0 | 3653.4/1 |
| 6 | vc1500 | 37 | pass | 290.0 | 15.0 | 3833.8/2 |
| 7 | vc1500 | 42 | pass | 472.0 | 25.0 | 3288.8/4 |
| 8 | vc1500 | 35 | pass | 209.0 | 5.0 | 3756/1 |
| 1 | vc3000 | 30 | pass | 209.0 | 4.0 | 3761/2 |
| 3 | vc3000 | 39 | pass | 434.0 | 7.0 | 3607.6/1 |
| 5 | vc3000 | 39 | pass | 154.0 | 6.0 | 3208.9/3 |
| 6 | vc3000 | 32 | FAIL drc-routed,engine-connected,model-parity-drc | 189.0 | 14.0 | 3677.5/3 |
| 7 | vc3000 | 50 | pass | 239.0 | 7.0 | 3609.8/1 |
| 8 | vc3000 | 39 | pass | 147.0 | 10.0 | 3803.7/1 |
| 1 | vc6000 | 30 | pass | 195.0 | 9.0 | 3558.1/3 |
| 3 | vc6000 | 41 | pass | 154.0 | 5.0 | 3408.7/2 |
| 5 | vc6000 | 35 | FAIL drc-routed,engine-connected,model-parity-drc | 198.0 | 80.0 | 3484.7/1 |
| 6 | vc6000 | 26 | pass | 148.0 | 9.0 | 3646.8/2 |
| 7 | vc6000 | 49 | pass | 211.0 | 79.0 | 3365.2/5 |
| 8 | vc6000 | 32 | FAIL drc-routed,engine-connected,model-parity-drc | 199.0 | 55.0 | 3721/1 |
| 1 | vc15000 | 32 | pass | 416.0 | 5.0 | 3713.2/4 |
| 3 | vc15000 | 39 | pass | 200.0 | 38.0 | 3721.5/3 |
| 5 | vc15000 | 40 | pass | 196.0 | 35.0 | 3580.7/3 |
| 6 | vc15000 | 41 | FAIL drc-routed,engine-connected,model-parity-drc | 336.0 | 43.0 | 3539.7/1 |
| 7 | vc15000 | 37 | pass | 210.0 | 4.0 | 3264.1/3 |
| 8 | vc15000 | 39 | pass | 178.0 | 7.0 | 3281.8/5 |
| 1 | lc11-1500 | 44 | pass | 167.0 | 4.0 | 3339/4 |
| 5 | lc11-1500 | 42 | pass | 173.0 | 4.0 | 3016.6/3 |
| 8 | lc11-1500 | 44 | pass | 203.0 | 4.0 | 3302.1/2 |
| 1 | late1500 | 37 | FAIL drc-routed,engine-connected,model-parity-drc | 193.0 | 4.0 | 3711/2 |
| 3 | late1500 | 41 | FAIL drc-routed,engine-connected,model-parity-drc | 236.0 | 4.0 | 3134.5/3 |
| 5 | late1500 | 65 | FAIL drc-routed,engine-connected,model-parity-drc | 179.0 | 4.0 | 3486.5/4 |
| 6 | late1500 | 40 | FAIL drc-routed,engine-connected,model-parity-drc | 545.0 | 137.0 | 3175.9/4 |
| 7 | late1500 | 30 | FAIL drc-routed,engine-connected,model-parity-drc | 162.0 | 4.0 | 3823.2/4 |
| 8 | late1500 | 44 | FAIL drc-routed,engine-connected,model-parity-drc | 361.0 | 242.0 | 2697.6/5 |
| 1 | rr15000 | 40 | pass | 626.0 | 148.0 | 3771.4/2 |
| 5 | rr15000 | 33 | pass | 561.0 | 8.0 | 3653.4/1 |
| 8 | rr15000 | 35 | pass | 224.0 | 4.0 | 3756/1 |
| 1 | lay-straight | 33 | FAIL drc-routed,engine-connected,model-parity-drc | 289.0 | 20.0 | 3749.1/3 |
| 5 | lay-straight | 35 | FAIL drc-routed,engine-connected,model-parity-drc | 211.0 | 175.0 | 3277.5/8 |
| 6 | lay-straight | 30 | pass | 180.0 | 4.0 | 3862.2/1 |
| 8 | lay-straight | 33 | pass | 140.0 | 4.0 | 3917.2/2 |
| 1 | lay-routed | 39 | pass | 150.0 | 13.0 | 3461.2/5 |
| 5 | lay-routed | 28 | pass (driver hung in its checks after engine-connected and was killed at 41 min; checks-only.ts re-ran every check on the same final board: all pass, 26 s) | None | None | 3477.9/2 |
| 6 | lay-routed | 21 | pass | 172.0 | 15.0 | 3601.2/2 |
| 8 | lay-routed | 38 | pass | 179.0 | 4.0 | 3115.7/3 |
| 1 | gs05-1500 | 41 | pass | 437.0 | 4.0 | 3880.5/4 |
| 3 | gs05-1500 | 28 | pass | 319.0 | 8.0 | 3538.8/3 |
| 5 | gs05-1500 | 30 | pass | 286.0 | 8.0 | 3807.6/1 |
| 6 | gs05-1500 | 32 | pass | 383.0 | 93.0 | 3273.7/5 |
| 7 | gs05-1500 | 25 | FAIL drc-routed,engine-connected,model-parity-drc | 533.0 | 55.0 | 3508.8/4 |
| 8 | gs05-1500 | 26 | FAIL drc-routed,engine-connected,model-parity-drc | 718.0 | 112.0 | 3478.3/6 |
| 5 | gs05-3000 | 44 | FAIL drc-routed,engine-connected,model-parity-drc | 362.0 | 49.0 | 3712.4/3 |
| 6 | gs05-3000 | 31 | pass | 215.0 | 94.0 | 3823/3 |
| 1 | gs05-6000 | 14 | pass | 359.0 | 4.0 | 3470.4/2 |
| 3 | gs05-6000 | 24 | FAIL drc-routed,engine-connected,model-parity-drc | 287.0 | 357.0 | 3719.8/5 |
| 5 | gs05-6000 | 24 | pass | 321.0 | 18.0 | 3969.9/4 |
| 6 | gs05-6000 | 13 | pass | 449.0 | 10.0 | 3927.1/1 |
| 7 | gs05-6000 | 14 | pass | 366.0 | 4.0 | 3468/2 |
| 8 | gs05-6000 | 17 | FAIL drc-routed,engine-connected,model-parity-drc | 422.0 | 34.0 | 3791.5/1 |
| 1 | gs05-15000 | 17 | pass | 349.0 | 17.0 | 3493.8/5 |
| 3 | gs05-15000 | 24 | FAIL drc-routed,engine-connected,model-parity-drc | 269.0 | 316.0 | 3719.8/5 |
| 5 | gs05-15000 | 20 | pass | 338.0 | 4.0 | 3847.4/3 |
| 6 | gs05-15000 | 10 | pass | 289.0 | 3.0 | 2896.1/2 |
| 7 | gs05-15000 | 17 | pass | 374.0 | 17.0 | 3467.5/5 |
| 8 | gs05-15000 | 26 | FAIL drc-routed,engine-connected,model-parity-drc | 432.0 | 102.0 | 3838/4 |
| 1 | gs05-30000 | 17 | pass | 383.0 | 18.0 | 3493.8/5 |
| 3 | gs05-30000 | 24 | FAIL drc-routed,engine-connected,model-parity-drc | 240.0 | 293.0 | 3719.8/5 |
| 5 | gs05-30000 | 20 | pass | 315.0 | 5.0 | 3847.4/3 |
| 6 | gs05-30000 | 10 | pass | 293.0 | 4.0 | 2896.1/2 |
| 7 | gs05-30000 | 17 | pass | 357.0 | 18.0 | 3467.5/5 |
| 8 | gs05-30000 | 26 | FAIL drc-routed,engine-connected,model-parity-drc | 426.0 | 76.0 | 3838/4 |
| 5 | lay-routed-gs05 | 25 | pass | 433.0 | 5.0 | 3713.9/3 |
| 5 | lay-routed-gs05-6000 | 22 | FAIL drc-routed,engine-connected,model-parity-drc | 317.0 | 46.0 | 3731.6/2 |
| 6 | lay-routed-gs05-6000 | 10 | pass | 300.0 | 6.0 | 3773.6/5 |
