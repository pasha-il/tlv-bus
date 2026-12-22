// Ближайшие автобусы на остановке рядом. Расписание: готовые файлы из GTFS минтранса (tools/timetable.py). GPS: Open Bus Stride API.
const TIMES = "https://pasha-il.github.io/tlv-bus/t/";
const API = "https://open-bus-stride-api.hasadna.org.il/", ZONE = "Asia/Jerusalem";
const MIN = 60000, PLACES = 4, CENTRE = [32.0755, 34.7764];   // Дизенгоф-центр: если место неизвестно или далеко
// Остановки Тель-Авива, Рамат-Гана и Гиватаима: по 12 знаков в системе 36 (номер, широта, долгота).
const STOPS = "01pe0djw0fku01sg0dqt0eu101sh0dsn0ey101zl0f5d0fqg02200cti0go1023z0bhp0ily02400bp40igj02910cl30hy902950cgn0hrc02ad0e1d0d0502b80b540f9l02g60ego0fma02nd0ee00g4b02ws0dgw0hl3032d0eon0fct032g0dhb0gw803580fbz0e1l035q0cdl0h2d035r0cd30h1e035u0geu0et6035v0gef0ewp035x0gfd0en503770hl30eui03990dgl0hmq039p0ea40fdz039y0ej60fpu0ffl0e4s0f4p0ffo0cg10e9h0ffp0cj90dfu0ffu0e760fgd0ffx0dwl0eze0fg10dx50f880fg50bcy0e380fg60cp60fyr0fg70bbv0bjj0fg80dx10f9e0fga0cvw0efd0fgb0b990c3u0fgc0b0r0bdl0fgd0e7d0fgz0fgh0cjt0g3c0fgi0ckc0fwm0fgk0el00go20fgq0bmo0bqf0fgr0gjm0hs50fgu0b8y0c410fgv0gc20etw0fgw0bbc0bu60fgy0fqk0ev60fgz0ggd0evi0fh00ba00bg90fh10ck00dnd0fh20fic0elt0fhc0h500ezc0fhd0hdz0gw70fi70dct0ctb0fi80i9z0fbn0fi90bxx0dbb0fib0hyq0f5i0fie0c6g0dik0fif0atu0bgf0fig0h5y0f630fih0i9j0fag0fij0asd0bbm0fil0cbp0dkj0fim0anl0bcv0fio0ij80fhp0fip0cfb0drt0fis0ajx0bii0fj90djj0cwq0fjd0ggo0g060fje0gih0g0a0fjf0cm70e8e0fjh0b1x0bgr0fjs0dtm0dzw0fk00cb80e5w0fk80ecu0h5c0fka0an90bca0fkj0eqc0g4y0fkk0er30g5r0fkl0f1y0g8l0fkm0f1q0g7p0fko0f2v0gi60fkp0f430gjy0fkq0f4h0gtv0fkr0g600hhd0fks0f530gtp0fkx0eg00ecy0fkz0hd60hd70fl00hn00ho10fl70bmp0bra0fm30bjv0ces0fm40dcd0dso0fm50dms0frz0fme0dgw0g4c0fmf0dh80g5h0fmg0ddy0gdw0fmh0dfw0ged0fmx0eks0ftj0fmy0h3n0hcr0fn30d5k0e030fn40elf0g0b0fn50dfb0e0k0fn60emc0fwh0fn70emd0fyy0fn80h7q0g2u0fn90fc60duj0fna0bky0btq0fnc0bk40c0o0fnf0gwa0ikt0fng0gph0ikw0fnj0eya0f130fnl0d5j0e340fno0eai0fc10fns0b6u0cav0fnt0b490ccl0fnu0bwi0dsj0fnv0gkj0heg0fnw0gxe0heb0fnx0h2v0hdo0fny0hce0hdd0fo00g750hg00fo10gle0hdu0fo20guo0hdr0fo50bvi0duv0fo60bgw0dz50fo70ddm0e470fo90de40e520foa0e9z0fbg0foc0h8p0gls0fog0hfy0i4u0foj0bka0dck0fok0cu90gnw0fon0d3j0ge70for0d8g0ge80fov0ca60fkq0fox0alu0c5a0fp20aop0cf00fp30b5f0chp0fp50ard0c170fp60awd0c3u0fp70eya0f0e0fp80ean0f1p0fp90dzt0ezg0fpa0b3t0cli0fpb0alr0byx0fpd0c0h0e550fpg0ctx0eeq0fpi0b3f0btx0fpj0b9a0byp0fpl0die0e0d0fpm0aa70bp00fpo0eb50dh20fpq0aph0c0t0fpz0az10c4c0fq40ba80d0t0fq50b960by90fq60b470bu70fqa0bgg0d1i0fqc0bw50da00fqe0ca30evs0fqk0gze0g190fqn0b9p0c7w0fr60b6m0ck80fr70bjl0c7c0frv0bi40cl10frw0bau0ckr0frx0bd10ckh0fry0bi10bsb0frz0bkl0bsb0fs00br70btl0fs10bux0byj0fs20bzc0c4u0fs30bli0c9j0fs40c250c3w0fs50byd0ceg0fs60bxy0cel0fs70bnp0cqi0fs80bo90cq00fs90c4b0cp60fsa0c3c0cp90fsb0bxx0cry0fsd0bw70cqx0fse0bwp0cql0fsg0acw0bnu0fsh0acl0bo10fsi0ehb0eq10fsj0eqg0eqq0fsk0d0z0gr80fsl0b420fa20fsy0grv0fw40ftc0a4v0bob0ftj0gsb0fw40ftm0bjr0e6k0fui0a7m0bo20fuo0aay0c5b0fuq0bws0cb00fuu0csr0cnt0fuv0e450dns0fv70bjs0c800fw50gfp0fbd0fwf0bdl0c0x0fwi0hv20f120fwj0huu0eyh0fx60gca0hwl0fx80b1z0d600fxb0bjn0fl90fxc0bj30fky0fxd0bi00fwz0fxe0a9d0b4o0fxl0d530du40fxn0emn0ddi0fxp0egt0d630fxq0e7n0d2x0fxr0dx60czw0fxs0dr20cvh0fxt0dj40cuv0fxu0del0ctz0fxv0d5w0cn20fxw0dde0cpr0fxx0dri0cxu0fxy0e2y0d390fxz0e1g0dbi0fy00dvl0da40fy10bu70cnh0fy20bhw0dg60fy30bco0dzz0fy40bhx0dhx0fy60gk00f520fy70gso0fa90fy80gr20f5m0fy90gu60feh0fya0ep70e400fyc0eys0e8u0fyx0eka0e330fyy0ek00e2f0fyz0e9d0e0b0fz00e9m0e0z0fz10c820ckv0fz30ck70dih0fz50cr30e3u0fz70d4p0ejd0fz90dmo0etd0fzb0e0b0f5w0fzd0e430fn50fzf0eg90gf90fzl0avj0cxh0fzp0d0o0eeu0fzq0cwf0e9p0fzr0d3u0eik0fzs0d480ei30fzt0bmo0d3s0fzu0asp0cjo0fzv0czl0e4x0fzw0ctx0e4r0fzx0cah0dq10g000gpx0eob0g010grz0epj0g020dkr0dsr0g030dkj0dsh0g040e440f3f0g050e330f400g090cki0dg40g0c0efs0fxu0g0d0crl0e4x0g0e0crw0e4o0g0f0cnq0e2n0g0g0cm80dvf0g0h0cbf0e4a0g0i0c8u0e6e0g0p0i3g0f640g0q0e0a0f510g0u0if00f5g0g0w0gvg0hq10g0x0b8r0dab0g0y0dih0f4x0g0z0igb0ezk0g130d3n0d680g140czr0djx0g160cvx0d900g170cyv0dct0g180d2m0ddn0g190d6h0dam0g1a0cnp0dgk0g1b0cmc0dbx0g1c0dj80dlf0g1d0djl0dm00g1e0cdu0dj50g1h0dov0e9c0g1m0fzi0fuf0g1q0ctz0cot0g1t0e4d0flk0g1v0iec0f2x0g1w0i650exx0g1y0hw40eul0g1z0hvv0esh0g200hxe0eu30g210i840f030g2h0bvi0dhl0g2o0dxm0f4r0g2p0bal0fcn0g2r0dfi0f2c0g2s0gh00hy10g2t0dnc0etf0g2u0bpz0d4y0g2v0bx00d6m0g2w0c1f0d6o0g2x0c7i0d6n0g2y0ces0d5k0g2z0chj0d4z0g300cjb0d9o0g310e9c0ddb0g320e9t0d8t0g390djj0d8g0g3b0bz20dai0g3e0d5g0hb20g3g0bx70e6g0g3m0d830dm60g3t0cjz0e9u0g3u0gim0ijd0g3w0drv0ew60g3x0ca50f4b0g3y0d6g0hcm0g3z0bhx0dcw0g4m0ban0dxx0g7c0dvf0ehn0g7d0cb60gzs0g7e0cb70h560g7g0c910gsi0g7n0cia0gg70g7r0clc0gan0g7y0dcs0ewa0g7z0dbn0ex70g800df00e9d0g810dd30g3c0g840d9s0f3h0g860cqu0fo10g870cs00fn50g880c9w0g6z0g890c9i0g6c0g8b0e3o0ewp0g8e0e950e9d0g8f0cen0gp90g8g0ccc0gp20g8h0c7w0hn00g8i0cag0hhj0g8j0esx0dcw0g8k0cn00g6p0g980e7c0ehv0g9f0dey0g3k0g9g0daq0g3o0g9h0cyw0g320g9i0elz0dek0g9k0d8l0f9b0g9t0f230dg70g9u0ez70dii0g9w0g760ekq0g9x0dj40foi0g9z0din0fow0ga00dix0fyu0ga40djf0e3u0ga80ei20d7s0gab0gc60elp0gac0cqy0g4t0gad0byd0i200gam0d5e0fji0gan0d860f8l0gao0chl0ghr0gar0e2x0dzz0gat0dr80fiy0gau0drd0fhn0gav0en50e3m0gaw0er50e3r0gb00c5a0hyl0gb10chc0ft20gb20cib0fri0gb40dw40e8j0gb50cya0g3e0gb70e2w0f2x0gb80e200f2y0gb90d450g340gbi0djy0e410gbv0fvv0gzj0gc50dvk0eiv0gcd0b840ghe0gce0ct70hm80gck0f2q0eza0gcm0c8d0fqo0gco0dur0dpa0gcq0bri0ff60gcr0e8j0g670gcs0ef40g240gct0ej00fse0gcv0gdt0f9s0gd20dui0eji0gd50c9x0f2h0gdb0g2t0ez50gdc0g4w0f0v0gde0bx00g9o0gdf0hlo0hlq0gdg0du80h2o0gdh0d610ekk0gdm0cw40duf0gdn0fy70fnb0gdo0e1n0h0y0gdp0e4v0h230gdr0eob0h650gdu0h4w0fch0gdv0fxe0fmm0gdx0cs80eaq0gdy0dsv0eju0ge10ch20d7l0ge20cta0hms0ge30d2l0eev0ge40cly0dw70gee0apj0dvc0geg0c130dth0gei0cy50ii80geo0cai0epa0gep0b6o0gb80geu0fxs0hjt0gex0h3o0ffz0gey0cax0edn0gf10bom0ffk0gf50c2d0fyj0gf60ba40gh50gf80d2n0fmr0gf90c7z0ges0gfa0b960fr00gfb0b760g220gfd0d3t0eyd0gfp0ca60fc00gfr0dou0epa0gft0buq0f090gfv0bur0f7t0gfz0bvb0eyi0gg30d320e7o0gg40d460dxp0gg50cbm0etj0gg60ce80et10gg70caj0hm50gg80d300hmu0gg90cn60hmp0ggc0cqg0ehw0ggr0dec0hcs0ggu0cdw0e1k0gh60eg60gf40gh80g7v0ibe0gh90gc10if50gha0fy90hsb0ghi0dt20df30ghs0chk0dp90ghu0dba0euv0ghv0b1n0gts0ghy0dtn0hcx0gi00dtv0hd60gi10g0t0fj50gi40gic0fj50gi50gt00fje0gia0gwg0fkr0gid0cmb0dei0gie0dcy0f1m0gif0dmi0f510gig0dox0f6q0gih0dsh0fas0gii0dso0fal0gim0cq00eu30gin0bxi0esj0git0d2a0dy40giu0cp90doa0giv0f240f070gj10cn30f5q0gj20cqp0ehr0gj30fp30f3w0gj60ce30di40gjd0c2v0fyu0gje0ca80eqp0gjg0b9q0fqq0gjh0b7d0g4i0gji0ca90eya0gjq0f1t0djn0gjv0cmk0d580gjw0fj00hkx0gjx0cn30d3s0gjy0ckg0ete0gjz0fyh0gnp0gk10cgj0etp0gk40fpw0f7l0gk50fx10h590gk90b3k0gqk0gka0fwd0gxj0gkd0gd60fk80gke0emt0guu0gkg0dgy0eph0gko0bqb0daw0gkp0c7t0ddf0gks0ctj0dp70gku0be90ghu0gkv0d8j0ez80gl40b510d0k0gl50fvs0ffr0gl60g160fio0gl70bfi0d1y0gla0chi0dpz0glb0e7r0g310gll0gep0fjc0glo0dso0dz80glq0cxk0evw0gls0duw0dxu0glt0crm0ev20glx0h0g0gy60gm20bit0fdo0gm30chu0fev0gm40h7t0f0r0gm50g170hje0gm60eol0f2i0gma0bbh0ffa0gmc0elu0gty0gmd0ddl0did0gmg0dmy0ehv0gmj0gtl0flj0gmn0bjy0deb0gmp0bwm0diu0gmq0c5m0dnv0gmy0fuv0geh0gn00edp0f310gn10h4c0h410gn20d5a0hek0gn30d520hdl0gn40d4s0hlb0gn50cax0hlm0gn80b8z0fvg0gna0bbw0ffn0gnd0avx0dg20gnk0c0o0db90gnm0bf10d1a0gnn0coy0es90gnq0bzh0g720gns0aql0dox0gnv0cak0fnr0go20c500ftm0go90bfj0e8k0god0fnc0ey50goe0cl30hm80gof0etd0f290goh0h8m0epr0goi0hz80f4j0gop0crb0ec80goq0gll0iiu0gor0cvd0ii60goz0gbq0i540gp30aoo0hlq0gp80e4n0ftl0gpi0eap0g7q0gpj0cdc0fxp0gpo0e3a0god0gpt0gb10g0d0gpu0fc90hjv0gpx0dk50esa0gq00ged0f920gq30dak0emp0gqq0fsc0f0m0gqr0fzn0ezb0gqs0fxp0ezc0gqt0g6y0f9f0gqu0frr0f030gqv0g6i0f570gqx0dw70f2f0gr40bln0gih0gr70dek0hd30gr80g090gjn0gr90fq70g6e0gra0fmq0fub0grd0cnp0diz0grk0bxx0esa0grl0d2r0e650gro0d0h0drj0grq0gmm0fzo0gs40dtu0h780gs60fuq0ffm0gsc0brw0gfo0gsh0gvo0gs00gsk0dv70f1y0gsq0e4x0ekw0gtz0dya0eko0gu10f470h3s0gub0fz30i1f0guc0g1s0i5g0gud0g6i0iat0gue0gf60iht0guf0g3y0i710gzw0ba80e520hej0bmu0deh0hek0ayn0da70hel0atd0diu0hon0fux0gdj0hoo0f6v0dkl0hop0dif0fv00hoq0ckd0gaq0hou0c8g0gm30hoy0ced0fv80hp00bf20fdo0hp20ca50ed50hp30csk0cqw0hp40dvl0gye0hp70c160esn0hpf0chw0e990hpj0i9l0f8v0hpn0c2h0duh0hqi0cjl0dwa0hqu0f5a0dks0hqv0ex30di60hqw0ens0dff0hr80ezu0e630hra0dgl0eqw0hrc0cbx0e8j0hrd0cn10ebt0hrj0car0ek40hrl0dmx0ejh0hrm0ejn0gli0hru0e680fxe0hry0eok0h0x0hsy0fsc0g980ikk0e5o0f1p0jcd0bby0e8s0jce0c3x0dte0jcf0fkt0evi0jcj0g6i0fz20jcl0fr40f970jed0con0e010jeh0e5u0h6m0jei0e680h5f0jg00abp0b800jg10aby0b9e0jg20afp0be40jg30ah50bgh0jg40an90bl40jg50anl0bm10jg60a8b0bp30jg80adi0bpn0jg90aby0brl0jga0abn0brw0jgb0ado0bqo0jge0ab30c0b0jgf0aax0bzo0jgg0ac80c5w0jgh0aa70c6i0jgi0aie0c140jgm0agj0c7m0jgn0agt0c8m0jgo0awe0boz0jgp0ayk0bp40jgq0b4o0bq00jgr0b6e0br00jgs0bb60btq0jgx0ars0c250jh00b200c5s0jh10b580c640jh80aqw0ch50jh90atq0cka0jha0auo0cmk0jhb0arj0cnk0jhc0ar50cok0jhd0aty0cos0jhe0aqi0cvd0jhf0aqb0cuw0jhg0axl0cs10jhh0ayh0csw0jhi0awd0ctn0jhk0ap90d0v0jhl0apf0d1p0jhm0av40cwx0jho0ar40d380jhp0asf0d2x0jhq0atx0d530jhr0azw0d5b0jhs0b5g0cvz0jht0b640cxg0jhv0bab0cw90jhz0b130dfh0ji00b260d930ji10aly0dpy0ji40awi0dl60ji50awb0dky0ji60awv0ds20ji70axc0dto0ji80b3t0dkz0ji90b2x0dy70jia0b3c0dy00jic0bbn0dxq0jif0bc10ebb0jig0beb0bre0jij0bcr0bru0jio0bp50bst0jit0bvx0bzj0jiu0byh0c2b0jiv0byz0c5l0jj00bjy0cg40jja0bhy0cka0jjc0bdd0cs80jjg0bxa0cm90jjl0c7l0c8q0jjn0c4t0cim0jjo0c4k0cg60jjp0cbu0cdq0jjq0cj70cg00jjr0c7h0cpr0jjs0clk0cml0jjt0cod0cix0jju0csb0cjm0jjw0cqk0cpo0jk20cri0cs80jk50cst0crr0jka0cu40cte0jke0cvc0csu0jkk0d050crt0jkl0d4r0cq30jks0bpi0czi0jkt0bq60czj0jku0bye0d0g0jkw0bxz0d2m0jl00bp80da10jl10bvl0dak0jl30byl0dh30jl40cb20cvx0jl50cb20cwm0jl70ccs0d1t0jle0c9u0ddy0jln0ce80d9c0jlp0ceg0d9p0jm70bie0dl80jm80bj40dl60jm90bfh0dn90jma0ber0ds10jmb0bo70dn30jmc0box0dn00jmd0bxu0dm80jme0bxe0dm80jmn0c1q0dty0jn20clu0drt0jnx0cph0d230jny0cr40d1e0jp10d1x0ddy0jp30dbg0cy30jpi0dd10d1h0jpj0dil0d5p0jps0dlr0d6n0jpu0dj10dcb0jpx0d8y0ddb0jq40djq0df10jq50dih0dj50jq60dnx0dct0jqf0dt30dhz0jqi0cq60dl60jqm0cs70doh0jqo0cth0do90jqq0czw0dmu0jqr0d020dqd0jqu0d690dtd0jqv0d760dto0jqw0d870dsw0jr80d4b0e3o0jrb0det0dkx0jrc0deo0djr0jrd0djp0dig0jri0dgc0dr30jrj0dec0dsp0jrk0dv40dmr0jrm0dnx0dpb0jrp0d9g0dv80jrq0df80dua0jrt0dgn0e140jrx0due0dx10jrz0dm90e0f0js00dms0dzn0js20dqy0dz90js40bxk0e5k0js50bxy0e6w0js60byg0e770js70bd70eo90js80bdl0epp0js90bw70ehz0jsa0bwn0ei80jsb0bsw0erj0jsc0bvs0enp0jsd0bu80erd0jsn0cac0ekh0jss0bf60ex30jst0bfz0ewq0jsu0bmd0esk0jsv0bo40esd0jt00bdw0f480jt10bd40f630jt20bm20f590jt30bnr0f4x0jt50bfh0fd20jt60bl10fb30jt70bli0f9u0jt90bs90f4z0jta0bsl0f5a0jte0c460et50jtf0c7m0esz0jtp0c9x0fbb0jtr0cl50feh0jty0ci20e9y0juh0dfe0e5r0jui0dju0e9b0jus0dpb0eoz0juv0cnp0evz0jv00cnn0f600jv20cmi0fd70jv30cpf0fd40jv40csn0fby0jv60cza0fc60jv70d0c0fd50jv90d3n0fdg0jva0d4h0fen0jvl0dgy0fa60jvo0dli0fci0jvr0e2i0cz70jw20e660dfk0jwa0e740di50jwb0eb10dgr0jwi0ede0dhm0jwo0eto0dgu0jwp0etr0dcl0jwr0f4c0dgj0jwt0e1b0dkg0jwx0e2h0ds10jx00ei40diu0jx10eb90do70jx60e100dzy0jx70dwu0e2v0jx80e0h0e2d0jx90e0f0e1b0jxb0e430dza0jxi0ekj0dj40jxj0el70dmf0jxk0emr0djy0jxl0ers0dkx0jxn0ek40dt70jxo0eu30dtf0jxr0ety0dmz0jxs0ewx0dmh0jxt0exd0dmb0jxz0esx0dya0jy00ej10dza0jy30etd0e0c0jy40eoh0e380jyj0fcp0dsl0jyk0fe60e490jym0fl10e490jyo0dwa0e9n0jyr0e7i0eba0jys0e7r0edt0jyt0eh00e9p0jyy0e5b0eo20jz20eaw0em10jz30e9h0emc0jz40eia0emo0jz60eq30edb0jz90ezc0e5c0jza0exz0e8r0jzc0eyd0ecq0jzd0eph0ep40jze0epj0epo0jzf0er10er40jzg0ey50eiv0jzi0eyf0el00jzj0e4a0evw0jzt0eds0ety0jzu0edi0esi0k0i0erg0ezi0k0j0eqt0ezw0k0m0ez30evo0k0n0ezh0ewc0k0s0f2h0f7j0k0t0f1s0f550k0u0f2i0fb60k0w0fmk0ef00k0x0fbp0e9q0k0z0fqj0ejz0k100fqg0eku0k110fy80eju0k120ftm0eo70k130fyd0epr0k140g6x0elj0k150g4k0epd0k160g680epr0k170gdj0eo10k180ffn0f1e0k1e0fh30f4n0k1f0f7k0fa80k1g0fa60f9q0k1h0f650fcw0k1i0f9c0fch0k1m0fhz0f930k1w0fw40f6y0k1x0g1j0fb70k1y0g220faw0k200g610fba0k210g640faz0k230g880fad0k2c0b9v0fxf0k2d0bc60fym0k2h0b8z0g700k2m0ba10gk60k2q0bxq0fgi0k2r0byy0fft0k2s0bu80fk40k2u0bu00flm0k2w0bne0fud0k2x0bng0fu20k2y0bik0fy30k2z0bh00fzq0k300btk0fru0k310buj0fsb0k320c6m0fh20k330c8l0fg80k370cgr0fg20k3e0ccb0fql0k3n0be40g780k3o0bee0g7t0k3p0bib0g8o0k3q0bj60gbe0k3r0bmz0gc10k3s0bvf0g6t0k3z0biy0gdi0k400bjk0gjn0k420bkh0glf0k460c3h0gb60k470c5h0gbg0k480cb90g950k490ccm0g9j0k4a0cj30g8d0k4b0cjm0g8i0k4g0c8j0gf60k4k0ckm0gjg0k4p0d400flc0k4r0d5n0fmn0k4s0d700flj0k4t0cta0fr70k4u0cu60fvf0k4w0cu30g0y0k4x0d5h0fvk0k4y0d5j0fz70k4z0det0fhd0k500dfm0fj10k570dqb0fnt0k5a0drh0fuf0k5b0dm80fxc0k5c0co40g3x0k5h0d1z0g5v0k5j0d8b0g390k5k0cos0gkr0k5l0czq0ges0k5n0d1x0gkd0k5r0dim0g1p0k5t0djl0g5a0k5u0djv0g9f0k5v0dmh0g240k5x0dnq0gho0k5z0dnh0glf0k600dpm0gkg0k610dqg0gkk0k620du40giz0k640du20gnb0k660be00gp30k670blr0gp20k680bm00grt0k690bu60gs00k6a0bq20gu30k6b0bpc0gxm0k6c0bpl0gxs0k6d0brn0h180k6e0bw20h7s0k6f0bvk0hbf0k6k0cca0gpd0k6m0ch30gvb0k6n0cjr0gvh0k6q0c1c0h6i0k6t0chp0h4k0k6u0chr0h420k6v0c2m0hio0k6w0c5a0hjp0k6z0chs0haz0k700chg0he10k720cgt0hl40k760cg80ho20k780cch0hu50k790cay0hun0k7a0cm90hx50k7b0czp0gp20k7c0d2p0gr60k7d0d630gsh0k7e0d7a0gtr0k7f0cpg0h0c0k7g0cmh0h8m0k7h0cou0h9c0k7i0cry0h9x0k7j0cuw0hah0k7k0cyi0h3j0k7l0czr0h4a0k7n0djy0grg0k7o0dj10gs60k7p0ddd0guu0k7q0df80gue0k7r0dhr0gx20k7t0dlz0gwd0k7u0dm30gvs0k7v0dse0gy10k7x0dh20h3v0k7y0d9s0h7l0k7z0dac0h7g0k800dhg0h5e0k810dgv0h9f0k820dh80hai0k850cym0hav0k8d0d4d0hol0k8e0d460hwa0k8f0d3w0hwp0k8j0dh30he80k8k0dgo0hg20k8l0dne0hde0k8m0dof0hdq0k8s0dh90ht20k8t0dhs0hx20k940e6r0fp70k950e0y0fv40k960e1e0fui0k9b0efd0fuj0k9d0ejl0fsm0k9e0eiy0g090k9f0dzs0g540k9g0e030g520k9k0ea40g830k9p0ecr0g810k9r0ed30gb80k9s0dyj0gcy0k9t0dxm0gdm0k9u0dyw0gks0k9v0e290gkj0k9x0e6i0gnu0k9y0e9c0ge20ka30eh80gkx0ka40ekp0g290ka60ent0g8e0ka70epx0gbg0ka90er10ghk0kaa0eif0gj50kae0fam0fhk0kaf0fc20fgc0kag0fis0ffl0kam0fna0fyx0kax0ft20fqd0kb70g370gmv0kba0e6u0gox0kbf0dxi0gu10kbg0dzd0gua0kbh0dyc0gul0kbn0e5n0ha60kbq0ehg0h640kc00ewe0gpe0kc10evv0gpp0kc30f2g0gyd0kc40f230gyy0kch0f330h0d0kcl0dvr0hel0kcm0dvu0heb0kcn0e1k0hee0kdz0g2e0gy80ke00g8b0gom0ke10g8e0gry0ke20gbj0gq20ke30gds0gpi0ke40g6f0gvv0ke50g440gx80ke80fyo0h2a0kea0fww0h7l0keb0g380gzy0kec0g7q0h710kee0fd00hea0kel0g640hc00kem0g7o0he40keo0gat0het0keq0gaq0he70ker0g5k0hj40kes0gby0hgr0keu0fyn0htk0kev0g7r0hvy0kew0g7b0hx50kex0gao0hw40kez0cbq0hz10kf10ckn0hyp0kf20csk0hz20kf30ctm0i0v0kf40ctw0i140kf50cwv0i8l0kf60cxh0idh0kf70cxm0i9d0kf80d360ic90kfc0d210ift0kir0fyg0hx20kiw0g5r0hz60kix0g5n0i1n0kiz0g7l0i3m0kj10gan0i4y0kje0gj90en10kjf0glt0eod0kjg0gzv0eq90kjh0h280erg0kjj0h7z0epx0kjn0gn60f130kjo0gvp0f2g0kjp0gxk0f320kjq0gir0f460kjr0gfd0f7o0kjs0gfy0f7o0kjv0ggr0fgx0kjx0h1i0fc20kjy0h170fci0kjz0hc10esq0kk20hf00etz0kk60h5q0f3i0kk80h8e0f930kk90hae0f9r0kka0hd50fbz0kkg0hys0f4n0kkm0icw0er90kky0gyb0fgd0kkz0gyz0ffw0kl10gva0fjw0kl60grc0fr00klc0hci0ff40kld0h4z0fls0klf0h7a0fmu0klg0hcm0flq0klh0hc40fln0klj0gyj0g1p0klk0gw10gce0klq0giw0gqw0klr0gne0gqy0kls0goj0gs60klv0gte0gtc0klw0gsl0gya0klx0gt70gyb0kly0gzv0gyk0km00gov0h6z0km10go80ham0km20h3b0h3i0km60gid0hfl0km90gfi0hl60kmc0gvl0hfl0kmd0gjm0hof0kme0gki0huv0kmf0gw40hni0kmk0h5i0hhl0kmm0h6j0hod0kmn0h6c0hos0kmo0h7p0hwj0kmp0h7v0hx10kms0hpm0gzv0knq0gj00hz40knr0gjm0i110kns0gjb0i1a0knt0gft0i8d0knv0ght0i7k0knw0ghn0i7a0knx0gvg0hy80kny0grd0i1x0knz0gsg0i200ko00gw30i270ko10gve0i8m0ko60gm80ih20kob0gvk0i9g0kod0gs00icj0koe0gsy0idt0kof0gtc0idj0koi0guu0igj0kok0h2j0i4b0kol0h2v0i4e0kom0gj30imf0ksh0fcm0hel0kt60gsb0gtp0kt70d1i0h4l0ktn0cd80d2k0ku50dd90eew0kua0dzm0f9x0kuz0byc0ctp0kve0bud0f6l0kvt0gi40fjv0kvx0h2t0fp30kvy0h2h0fng0kvz0gwh0gdw0kw00gve0gq10kx90cit0dw40l0u0f5j0dl20l150cox0ep00lzo0epq0h3w0m0q0clb0cm60m0r0cow0cnu0m0s0e9g0fqk0m0v0hlk0hx50m0w0hl10hou0m0x0hge0htw0m170h4v0heh0m1f0g3k0hqz0m1g0g1o0hrb0m1i0b3i0civ0m1j0eb80fgk0m1l0e6d0fdp0m1q0ddl0fhj0m1s0eql0edg0m1t0cw00hz00m1w0csc0gby0m1x0ddx0efi0m1y0gnd0f0u0m2a0a4b0bbu0m2c0fa10e5i0m2r0bl60dus0m2s0bli0duo0m300d0s0hyh0m310d7i0hy50m340c2p0dv10m350by90dw30m380bzj0h670m3c0brf0h3i0m430crv0gbl0m440cc70e810m470byb0dfo0m490e310fhk0nk20csd0itl0nxe0bm70ir00o0k0bn70ipc0o260bfp0bg90o270bfz0bgc0o280bpq0blf0o2a0bqr0blm0o2q0bh20j830o310bf60ipy0o7l0b940im50oa30bbb0iz20oac0ak30ihv0oaq0bdh0itx0oar0b5p0iyt0odm0b700iz60ohl0bsl0j7e0ohm0bnt0j7q0ohu0bb00j1w0om50bu40j510om60bzh0j2t0om70cgm0iz20p9i0b8k0ilh0p9o0b0m0iru0pe20cyu0ixk0pe30d9e0j0d0pe40d6n0j5h0pf00d5a0j9t0pf10d8t0j3y0pf20d8m0ixj0pf30d3p0iwx0rye0a0u0bm20ryf0a1g0blh0s490b4n0ink0s4e0bar0izb0s5c0br80j540s5d0bux0j1z0s7i0c9p0iyi0s7j0ca60iz90snk0cqh0ifp0stg0fo30eto0szq0ao10j1o0t5g0bd80iu20t5h0bbe0j0b0tet0bql0iub0teu0bx60j6k0tf00bs80iat0tf40cs10ito0tf60bpd0ie90tf80bgk0j8a0tfw0bey0ipw0tg00bo90j870tg40bc60j540tg60bc90j4t0tu20c2s0j200u180bm30j430xz10bht0ghw0y3v0d0w0csd0fzh0eql0h930fzj0ev90ifj0fzo0fdg0j0e0rqy07w50bbu0rrb08640bht0rro08jx0bou0rtt08wk0bqq0rx508za0bg70rxl092a0b600ryy09dz0b1w0s0c09ry0b580s0g09w30bhv0s0j0fw10k7i0s0l0ev70jjh0s0p0et70k5u0s0y0eru0kl40s1n0eqf0l010s2a0et30lev0s5o0ey50lrw0s5s0f0t0m3y";

// Станции красной линии רק״ל.
const RAIL = "20362 20366 20375 20399 20451 20546 20701 20703 20705 20707 20709 20711 20713 20715 20717 20719 20724 35962 35975 35988 36065 36185 36201 36250 36300 36304 36307 36309 36313 36322 36347 36370 36492 36496";
const STATIONS = new Set(RAIL.split(" ").map(Number)), isRail = line => /^R\d$/.test(line);

const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 94200);
// Места рядом: остановки в 150 м друг от друга — одно место, до 3 в каждом, и станция רק״ל до 300 м. Ближнее первое.
const nearest = here => {
  let all = [];
  const n = (i, k) => parseInt(STOPS.slice(i + k, i + k + 4), 36), places = [];
  for (let i = 0; i + 12 <= STOPS.length; i += 12) {
    const at = [31.9 + n(i, 4) / 1e5, 34.6 + n(i, 8) / 1e5], far = metres(here, at);
    if (far < 1500) all.push({ code: n(i, 0), at, far });
  }
  all.sort((a, b) => a.far - b.far);
  while (all.length && places.length < PLACES) {
    const first = all[0], same = all.filter(x => metres(x.at, first.at) <= (STATIONS.has(x.code) ? 300 : 150)).sort((a, b) => metres(a.at, first.at) - metres(b.at, first.at));
    const kept = same.slice(0, 3), station = same.find(x => STATIONS.has(x.code));
    if (station && !kept.includes(station)) kept.push(station);
    places.push(kept.map(x => x.code)); all = all.filter(x => !same.includes(x));
  }
  // Станция в пределах километра всегда доступна стрелкой, даже если остановок вокруг много.
  const station = all.find(x => STATIONS.has(x.code));
  if (station && station.far < 1000 && !places.flat().some(c => STATIONS.has(c))) places.splice(1, places.length < PLACES ? 0 : places.length - PLACES + 1, [station.code]);
  return places;
};

const iso = ms => new Date(ms).toISOString().slice(0, 19) + "Z";
const get = async (url, what) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error("HTTP " + r.status + " for " + what + ": " + (await r.text()).slice(0, 200));
  return r.json();
};
// Едут так же: три четверти ближайших остановок одной линии рядом с остановками другой, и наоборот.
const meets = (x, path) => path.some(y => metres([x.lat, x.lon], [y.lat, y.lon]) <= 120);
const sameWay = (p, q) => { const n = Math.min(8, p.length, q.length), part = (a, b) => a.slice(0, n).filter(x => meets(x, b.slice(0, n + 3))).length / n; return n > 0 && Math.min(part(p, q), part(q, p)) >= 0.75; };

// Где автобус на своём маршруте: ближайший отрезок между остановками, с поправкой на время.
const snap = (pos, stops) => {
  let best = null;
  for (let i = 0; i + 1 < stops.length; i++) {
    const a = stops[i], b = stops[i + 1], bx = (b.lon - a.lon) * 94200, by = (b.lat - a.lat) * 111195;
    const px = (pos.lon - a.lon) * 94200, py = (pos.lat - a.lat) * 111195, len = bx * bx + by * by;
    const t = len ? Math.min(1, Math.max(0, (px * bx + py * by) / len)) : 0, off = Math.hypot(px - t * bx, py - t * by);
    if (off > 400) continue;
    const plan = a.at + (b.at - a.at) * t, cost = off + Math.abs(pos.at - plan) / 10000;
    if (!best || cost < best.cost) best = t > 0.95 ? { cost, i: i + 1, t: 0, plan: b.at } : { cost, i, t: t < 0.05 ? 0 : t, plan };
  }
  return best;
};

const short = name => (name ?? "").split("/")[0].replace(/-חולון$|-בת ים$|-רמת גן$|-תל אביב יפו$/, "").trim();
// Где сейчас автобусы этих линий. GPS — дополнение: сервер бывает медленным, и расписание от него не зависит.
const LIVE_AT = new Map();
const places = async (refs, now) => {
  if (now - storage.get("noLive", 0) < 10 * MIN) return null;
  const spots = new Map();
  try {
    await Promise.all(refs.map(async ref => {
      let kept = LIVE_AT.get(ref);
      if (!kept || now - kept.now < 0 || now - kept.now >= MIN) LIVE_AT.set(ref, kept = { now, rows: get(API + "siri_vehicle_locations/list?offset=0&limit=40&order_by=" + encodeURIComponent("recorded_at_time desc") + "&siri_routes__line_ref=" + ref + "&recorded_at_time_from=" + encodeURIComponent(iso(now - 20 * MIN)) + "&recorded_at_time_to=" + encodeURIComponent(iso(now + MIN)), "live") });
      for (const r of await kept.rows) {
        const key = ref + "@" + Math.floor(Date.parse(r.siri_ride__scheduled_start_time) / MIN), at = Date.parse(r.recorded_at_time);
        if (r.lat && r.lon && !(spots.get(key)?.at >= at)) spots.set(key, { at, lat: r.lat, lon: r.lon });
      }
    }));
  } catch (e) { storage.set("noLive", now); LIVE_AT.clear(); return null; }
  return spots;
};
// Полночь по Израилю и день недели (0 — воскресенье).
const DAY = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const today = now => {
  const p = Object.fromEntries(DAY.formatToParts(new Date(now)).map(x => [x.type, x.value]));
  return { zero: Math.floor(now / MIN) - +p.hour * 60 - +p.minute, day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) };
};

async function buses(codes, now) {
  const files = await Promise.all(codes.map(c => get(TIMES + c + ".json", "timetable")));
  const { zero, day } = today(now), groups = [], once = new Map();
  files.forEach((file, k) => file.l.forEach(l => {
    const deps = [], stops = l.s.map(([lat, lon, off]) => ({ lat, lon, off }));
    // Рейсы после полуночи записаны вчерашним днём, с минутами больше 1440.
    for (const [d, start] of [[(day + 6) % 7, zero - 1440], [day, zero]]) for (const [days, text] of Object.entries(l.d)) if (days.includes(d)) {
      let m = 0, run = 0;
      for (const x of text.split(" ")) {
        const [step, r] = x.split(":"); m += +step; if (r !== undefined) run = +r;
        const at = (start + m) * MIN;
        if (at > now + 130 * MIN) break;
        if (at >= now - 25 * MIN) deps.push({ at, run });
      }
    }
    if (!deps.length) return;
    const path = stops.slice(l.i + 1).map((x, i) => ({ ...x, name: l.a[i] }));
    let g = groups.find(g => isRail(g.line) === isRail(l.n) && g.paths.every(p => sameWay(p, path)));
    if (g) { g.paths.push(path); g.many ||= g.line !== l.n; } else groups.push(g = { paths: [path], line: l.n, many: false });
    for (const d of deps) {
      const key = l.r + "@" + (d.at / MIN - d.run);
      if (!once.has(key)) once.set(key, { ...d, l, stops, g });   // рейс через две остановки места: берём ближнюю
    }
  }));
  const soon = [...once.values()].filter(d => d.at > now - 10 * MIN).sort((a, b) => a.at - b.at), spots = await places([...new Set(soon.map(d => d.l.r))].slice(0, 6), now);
  const until = g => short(g.paths[0].filter(x => g.paths.every(p => meets(x, p))).pop()?.name), rows = [];
  for (const [key, d] of once) {
    const { l, g } = d, row = { g: groups.indexOf(g), line: l.n, to: g.many ? until(g) || short(l.t) : short(l.t), at: d.at, eta: d.at }, pos = spots?.get(key), from = d.at - d.run * MIN, scale = d.run / (l.s[l.i][2] || 1);
    const on = pos ? snap(pos, d.stops.map(x => ({ ...x, at: from + x.off * scale * MIN }))) : null;
    if (on) {
      if (on.i > l.i || (on.i === l.i && on.t > 0)) continue;   // уже проехал
      const late = pos.at - on.plan;
      row.eta = d.at + (on.i === 0 && on.t === 0 ? Math.max(0, late) : late); row.away = l.i - on.i; row.seen = pos.at;
    }
    if (row.eta >= now - (on ? 2 : 1) * MIN) rows.push(row);
  }
  return { name: files[0].n, seen: !!spots, from: files[0].g, rows: rows.sort((a, b) => a.eta - b.eta).slice(0, 90) };
}

const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const P = (light, dark) => ({ light, dark });
const GROUND = P("#F3F5F4", "#101514"), INK = P("#14201D", "#EEF3F1"), GRAY = P("#14201DB3", "#EEF3F1B3"), LIVE = P("#0A6B47", "#56D49C");
const PLATE = P("#14201D", "#FFD84A"), ONPLATE = P("#FFD84A", "#14201D");
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const FORMAT = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: ZONE }), clock = ms => FORMAT.format(new Date(ms));
const plate = (line, w, h, font) => Text(line, { font, weight: "bold", color: isRail(line) ? "#FFFFFF" : ONPLATE, background: isRail(line) ? "#C8102E" : PLATE, cornerRadius: 8, width: w, height: h, lineLimit: 1, minScale: 0.6, textAlign: "center" });

const ahead = (s, now) => s.rows.filter(r => r.eta >= now - MIN);
const fresh = (s, now) => now - s.ok < 45 * MIN;
// Время прибытия, а не «через N минут»: между обновлениями виджета минуты быстро стали бы неправдой.
const wait = r => (r.seen ? "≈" : "") + clock(r.eta);
const how = r => r.seen ? (r.away ? "был в " + r.away + " ост." : "был рядом") + " в " + clock(r.seen) : "по расписанию";
// Одна строка на группу: ближайший автобус и те, что едут так же следом.
const grouped = rows => { const m = new Map(); for (const r of rows) (m.get(r.g) ?? m.set(r.g, []).get(r.g)).push(r); const all = [...m.values()].map(([r, ...rest]) => ({ ...r, rest })), low = all.filter((r, i) => i > 2 && isRail(r.line)); return [...all.slice(0, 3), ...low, ...all.slice(3).filter(r => !low.includes(r))]; };   // поезда не теряются в длинном списке
const then = r => !r.rest.length ? how(r) : r.rest.some(x => x.line !== r.line) ? r.rest.slice(0, 2).map(x => x.line + " " + clock(x.eta)).join(", ") : "потом " + r.rest.slice(0, 2).map(x => clock(x.eta)).join(", ");
const brief = name => name.length > 22 ? name.split("/")[0] : name;
const tone = r => (r.seen ? LIVE : INK);

widget = {
  layout: 2,
  initialState: { places: [], pick: 0, place: null, name: "", rows: [], ok: 0, seen: false, from: "", err: "" },
  refreshMinutes: 15,
  async load(ctx) {
    const s = ctx.state;
    let at = CENTRE, err = "";
    try { const here = await location.current({ maxAge: 120, precise: true }); at = [here.latitude, here.longitude]; } catch (e) { err = "Показан центр города"; }
    if (!err && !nearest(at).length) { at = CENTRE; err = "Показан центр города"; }
    if (!s.place || metres(at, s.place) > 250) { s.pick = 0; s.place = at; s.places = nearest(at); }
    const codes = s.places[s.pick % s.places.length], got = await buses(codes, ctx.now);
    Object.assign(s, { name: got.name ?? "Остановка " + codes[0], rows: got.rows, seen: got.seen, from: got.from, ok: ctx.now, err });
  },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    async nextStop(ctx) { const old = ctx.state.pick; ctx.state.pick = (old + 1) % Math.max(1, ctx.state.places.length); try { await widget.load(ctx); } catch (e) { ctx.state.pick = old; throw e; } },
  },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { return Array.from({ length: 16 }, (_, i) => ({ at: ctx.now + (i + 1) * 5 * MIN, state: {} })); },   // уехавшие автобусы уходят из списка
  render(ctx) {
    const s = ctx.state, f = ctx.family, now = ctx.now, W = ctx.width, H = ctx.height, small = f === "small", wide = f === "extraWide", tall = f === "extraLarge", big = tall || wide || f === "large";
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: LIVE, color: INK, design: "rounded", lineGap: 3, padding: 4, align: "leading", ...FULL };
    const again = Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Обновить", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing" }));
    const every = ahead(s, now), rows = grouped(every);
    if (!rows.length) {
      const say = s.ok && fresh(s, now) ? "Нет рейсов" : "Ищу рейсы";
      const next = s.places.length > 1 ? Button({ action: "nextStop", maxWidth: "infinity" }, t("Другая остановка", small ? 13 : 15, "semibold", { height: 36, maxWidth: "infinity", border: { color: { color: INK, opacity: 0.2 }, width: 1 }, clip: "capsule", minScale: 0.7 }))
        : Button({ action: "refresh", maxWidth: "infinity" }, t("Обновить", 15, "semibold", { height: 36, maxWidth: "infinity", border: { color: { color: INK, opacity: 0.2 }, width: 1 }, clip: "capsule" }));
      return VStack({ ...root, spacing: 8 }, Icon("bus", { font: big ? 48 : 34, style: "fill", color: PLATE, label: "Автобус" }), Spacer({ minLength: 0 }), t(say, small ? 17 : big ? 28 : 20, "bold", { lineLimit: 2, ...LEFT }),
        s.name && big ? t(s.name, 15, "regular", { color: GRAY, privacy: true, ...LEFT }) : null, HStack({ margin: { horizontal: -4, bottom: -4 } }, next));
    }
    // Название остановки — кнопка: переключает на соседнюю.
    const stop = (font, o = {}) => Button({ action: "nextStop", label: "Другое место", ...(small || big ? { maxWidth: "infinity" } : { width: 160 }) }, HStack({ spacing: 6, height: 32, ...LEFT },
      Icon("bus", { font: 17, style: "fill", color: PLATE, label: "Остановка" }), Text(small ? short(s.name) : brief(s.name), { font, lineGap: 0, weight: "semibold", color: INK, lineLimit: big ? 1 : 2, minScale: 0.8, privacy: true })  , big ? Icon("caret-right", { font: 17, color: GRAY, label: "Следующая" }) : null, Spacer({ minLength: 0 }), o.tail));
    if (small) {
      const h = Math.floor((H - 40 - 32 - 24) / 2);
      return VStack({ ...root, spacing: 0 }, stop(13), List({ id: "buses", spacing: 0 }, rows.slice(0, 12).map(r => HStack({ spacing: 8, height: h, ...LEFT }, plate(r.line, 44, 26, 15), t(wait(r), 17, "bold", { color: tone(r), monospacedDigit: true, minScale: 0.7, ...LEFT })))));
    }
    const row = h => r => HStack({ spacing: 12, height: h, ...LEFT }, plate(r.line, 44, 28, 13),
      VStack({ align: "leading", spacing: 4, ...LEFT }, t(r.to, 13, "semibold", { minScale: 0.8, ...LEFT }), t(then(r), 13, "regular", { color: r.seen && !r.rest.length ? LIVE : GRAY, minScale: 0.8, ...LEFT })),
      t(wait(r), 13, "bold", { color: tone(r), monospacedDigit: true, width: 56, frameAlign: "trailing", minScale: 0.9 }));
    const head = HStack({ spacing: 8, height: 32, margin: { top: -4 } }, stop(15), wide ? null : again);
    if (!big) return ZStack({ ...root, align: "topTrailing", padding: { horizontal: 4, bottom: 4 } }, List({ id: "buses", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, stop(13), Spacer({ minLength: 0 })), rows.slice(0, 12).map(row(Math.floor((H - 68) / 2)))), again);
    const first = rows[0], note = s.err ? s.err : now - Date.parse(s.from) > 45 * 1440 * MIN ? "Расписание устарело" : !s.seen ? "GPS сейчас нет" : null;
    const hero = HStack({ spacing: 16, height: 56, ...LEFT }, plate(first.line, 84, 56, 28),
      VStack({ align: "leading", spacing: 0, ...LEFT }, t(wait(first), 28, "bold", { color: tone(first), accentable: true, contentTransition: "numericText", ...LEFT }), t(note ?? how(first), 15, "regular", { color: note ? GRAY : tone(first), minScale: 0.85, ...LEFT })));
    const top = wide ? 32 : 24, list = room => List({ id: "buses", spacing: 0 }, Header({ height: top, padding: { trailing: wide ? 32 : 0 } }, t("Следом", 15, "regular", { color: GRAY, ...LEFT })),
      rows.slice(1, 13).map(row(Math.floor((room - top) / Math.max(1, Math.min(6, Math.floor((room - top) / 48)))))));
    if (!tall && !wide) return VStack({ ...root, spacing: 8 }, head, hero, list(H - 40 - 28 - 56 - 16));
    // Большой размер добавляет времена по линиям.
    const lines = [...new Map(every.map(r => [r.line, every.filter(x => x.line === r.line)]))].slice(0, wide ? 5 : 3);
    const table = VStack({ align: "leading", spacing: 8, ...LEFT }, t("По линиям", 15, "regular", { color: GRAY, height: 20 }), lines.map(([line, all]) => HStack({ spacing: 12, height: 26, ...LEFT }, plate(line, 48, 26, 15),
      [0, 1, 2, 3].map(i => t(all[i] ? clock(all[i].eta) : " ", 15, i ? "regular" : "semibold", { monospacedDigit: true, maxWidth: "infinity", frameAlign: "leading", color: i ? GRAY : INK })))));
    const tableH = 20 + lines.length * 34;
    if (tall) return VStack({ ...root, spacing: 8 }, head, hero, list(H - 40 - 28 - 56 - tableH - 24), table);
    return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 8, ...FULL, frameAlign: "topLeading" }, head, hero, Spacer({ minLength: 0 }), table), ZStack({ align: "topTrailing", margin: { top: -4 }, ...FULL }, list(H - 36), again));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const r = ahead(ctx.state, ctx.now)[0]; return r ? VStack({ spacing: 0 }, Text(r.line, { font: 13, lineLimit: 1, color: "secondary" }), Text(wait(r), { font: 17, weight: "bold", lineLimit: 1, minScale: 0.6 })) : Icon("bus", { font: 28, style: "fill", label: "Автобусов нет" }); },
    rectangular: ctx => { const rows = ahead(ctx.state, ctx.now).slice(0, 2); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(rows.length ? brief(ctx.state.name) : "Автобусы", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6, privacy: true }),
      rows.length ? rows.map(r => Text(r.line + ": " + wait(r), { font: 15, lineLimit: 1 })) : Text("Пока нет", { font: 15, lineLimit: 1 })); },
    inline: ctx => { const r = ahead(ctx.state, ctx.now)[0]; return Text(r ? "Автобус " + r.line + ": " + wait(r) : "Автобусов пока нет"); },
  },
};
