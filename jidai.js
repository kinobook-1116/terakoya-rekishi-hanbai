/* 問題文のはじめに「江戸時代、」などを足す（2026-12-25 木野さん「苦手問題ランダムとかで出てくるときに、これが何時代なのか、何世紀なのか、がわかるような問題文になってないと困る」）。
   表は tools/jidai.txt（「足す言葉｜問題文」）から node tools/jidai.js が書く。直接直さない。問題文は入らない（問題文から作った短い印だけ）。
   画面に出すときに足すだけで、問題データと記録の名前（HUB.log の q）は変えない。だから正答率・復習・苦手は前のまま続く。
   JIDAI.key(st, q)：その問題の見分け方（tools/jidai.js と同じものを使う）　JIDAI.lead(st, q)：足す言葉（なければ ""） */
window.JIDAI = (function () {
  var T = /*表*/{"鎌倉時代の":"nim5kd9cbugjrfbr5lkjjmjbjp3ghw13qrkffyzjc07yf23dkgqk67bgh4lbju2x6xewwfiqnv5d8ai24v4zb2dx2v9g33zrezcia3t6d13v9v8xv0c7aiv8q28gv3dhwinxq2l2jtxxwqzijq0o78alc7wyh4gvmiktcef6x09ikt7gbs294lp6ysfcn6u1g012x38dbxmra1k6w0gqilr8txn23h7lf4qth3k5wm371s1nffs5c8qyvplu5hp5",
"鎌倉時代、":"xdu91x3hxvbpu2ioxild7uftwawga100djtxugssxfkhfokhxenkduidvp31nd3lxfbq58efxuxqus4cej8pdrfvxtnx2l46w5wo0d3842pfe536n12y2t8yc4z6htxtdm5etsnlf2bh3l9xpil7fh8bye69lhgjmcwv7h6h42gklauvqa9unqx37olkit6qtab9fka50roqumkodvsu6yl4oq0eol1seqrkcqbcpe6hzqqvuiwkznatz9ym77qx644wglkw6dtb1x97b4dh0bx24bui41qeowo2tt3dx8759xdfhgixeg4stdjwz011zebprspxmxvd1y1xch9jrpyhyi9cpcy9zh5affh5x329pqrp0w03av2qp3g3vlzrssvoc7kur39cj3hndqguoauqlnmt3ucpatsldrbddzeq526ldzm7b2upv185cdkmto9i3eyzbhl5721hsmk77kx1hrpqqokuxrer0qmmkhg96dbsbxbd96ypqdj67d1dw1i20vmcucqd1vubwcmj6zwyge6qxbljmi75yz2qa2wyz8m1twt5jq3pp1323pyh8s87f2y30tjqmmpm4x0842tqbgr0cy60a2lnt8vt3x2f7365vb96glsghgy1swn0k95y1lct13ti9vinkhgff7qnprghhpqtsym60a5o5g80c5re1d1fee4yc2goo72qqpht6gk2a4r11lubl4dg9wwz9o1zvkyx",
"鎌倉時代の作品。":"19hqhqrnijjnvbqtx4t8yr7ufhoev02tpb6lvf6rw9rtgi2mct95s0d87l96dfihervnaxpgo8gyuy5c9t5qk90om40hl2ht",
"鎌倉時代の人物。":"t2eyiv8uot4hm2nm3yhpyof8ud5ic68akkwojet5heseaanigkkry17242b7gob2lidy0t3iziscatbipyintvdzr0m43a7pbdq2ueyqfemay5iwetxj5cgj",
"室町時代、":"1c3ynapzwulch5fpkrs4pwnpl0i6uqwym6td4iu4y56nmwagkq62mt9ekqnbjxg3qwaov2v1qw9sw118a0cmcb5y4aytyl6ul03ub07bpr8vsqjwnkbhl8azzuum0hropg3414xpila1fi8bcqq4ly7lcpsyq2l6cpt1r2nr5g7wvuahniddq0rsr26s6ffw652ul2mxdm719fop2lden4t791magqaskmoseleqec5id8o9pkcf3ujx0cdaiqn4cc71o6imfpo65fx1lc40fmfhf7dqzjdddt3y944zkji55ivbtkx4gj8utjusmbp2nh9fdgy38xdxnyzn86yehy5ffh85ofos95t5g402oumf0u64vlw1nhbvpfxkbuezvazu0kqo",
"室町時代の日明貿易。":"nra9snbknq891akrflcp977vrtoj32fz2vhj5y55753du3wufxflj1gp",
"室町時代の":"aes5d05nw3qjv1ul1aqh93zbpw22duvxu36dqhw8o75hejvkfio2s6v2q4t15gl5apszbdyx7xz79q9vvtaz2e3kdc0kdslhx6r80wfy3l8ow24mdhj0imho",
"14世紀の":"0h2e2sm80b0rzb6b",
"室町時代の町で、":"cm9qixogv4t3wbh4",
"室町時代の人物。":"qwxsyme8udaxd5c1lwrmu3wyl43wtaul5isiqx66eelnjkg1",
"戦国〜安土桃山時代、":"h2slkb3qmoqmcsnw2f75295w7nz6rq8xgc45jf05val4t20zqchgpocrlya5jzhxpzvhh70pfrwvzx5pyp284o6e8dv4edg0kxp95v2xjdp2a6ymr6k06yc0kwvepwvltb40rzgdachzlx4xeltxe02kko0b4iv8e4xr3jrfirsobqmf6phsmhiwzo4q4sbwhkij1whryitdwnm49y0zpxen1o6jr801n5bd4en21pgjyfu6jipnvxe7r3rnhe5r",
"戦国〜安土桃山時代の":"qb2zf73vtw5mdgsd1nulk48iyjfz8ougo9xmtqjd9xjlqyv0wnmlvp2b",
"戦国時代、":"a0upuumq55lkpmfrynhms0mi",
"戦国〜安土桃山時代の人物。":"aixn82mmpk0wcsj4a9qn6eyc3eu40wfg2eo7v08r",
"戦国〜安土桃山時代のできごとで、":"5vrtdtxtpxvzc418lw9p21y8nbtbv745k8yfh67fyasali0j2i8p60i0yg1cyfhqpbmoygow",
"安土桃山時代の":"w5dkwevizsp1u90g90yaag56",
"安土桃山時代、":"lny0a77qe52jgwsucm3kpe3r5qqhrcnvb70ea6r4b37utep9pewwvd1v",
"戦国〜安土桃山時代に入ってきた言葉で、":"5jg68yag",
"安土桃山時代の終わりごろ、":"wx8ssq60",
"江戸時代、":"tz18ury61ifg6um41sn4qpq409euqtc8oxr7jzhnq400jui1ywx99g0b8xn3rl2lo4acc4bkk35iijkah42302m487285nf1ui21r1q790b8k6d255uytinrop6x5ost5kfsynhqerkzp925fhbpd0gpyki3htirwqck8kzav4ryrbt1izdvncrv0o2y897a7nuz7copoo3ve3gcxjryv5ov9we6rm53xeklnm5f64b4c58mi365mxc2rox40lq0cmxnqmj27evejwh3w8oc35f18m7tefkqxf7k5yw7vkc3sidkvqcx2yxw1nux5smh7vqllp6brfttybeq5w8w1sfv4grpsps2mdw9cf7wvc7hej74ea3fmbtsz7xj6flu6b2x14bx2oyjok344dz21pwnuv5k0t50dmtew7owctndzptp0n6fvtu9t78a9g3bk2dilvktlrw1ikjyo51iuuaymjcnbbkx734w2fg6gdjivj17jcvlfb73nl7uydjcptazw9kwaxyybl932vssibx0vayis0lgwbtmhvknve2hsly8va0r3umnvc8d8vh8wc3uh5zrva018pycv899jwyhvdx9l1efvaeyuynuwcp36aymv61hkjygvb5hjufbp1wwtjv7z4oql7v55q2xrpateuzw6fl40d13bcddwvgvch6ef5dlg2843xlk5utnj9yrb0srv1lbv065u5xadvl99vjbbtip8z26j3fzp1df99i3s1cp8v0c5o3xkniufundbgvzz7vsmpu8w0fyf46d8ouvl3lfas2gjj4jz22nqah6afwe4i2e2tn2mesmp30gur48djeeokhoa2mtuvm0um4em6uqxxfks5umig29nht3aug5m1sgfann6ulgotat3vafnbo9wpnkk6iduc0cwefowg1ch9y41zo5ms2rcr46xuh5qa8u159cu8ru0erb3g6hl7wlmz0ivha158kjq5lnvcy9xwwufb9hke5qptbrqfhy969hgu2x984zlkle04qsjdqlfzl7plrzr0e17ocsqe4gizaiu2kcqqmgophucrbqydda6aho88c63l5irbghfqv46vzgjx36z6a99dgrh4ihghpqkxvwyhkzfag5d0dnaz449375k7awhgj3rt01u4nvmx3kplhhiln8q9ient7xu9341y0hok0xprlr7g9b49tqs6jdgcrsrm8z7m1b2v4kfm39mblx1xod1kaq6c2gvmd6eyyowe1s5eznc0b4c4ou0ofo5gqbjtx2rw33wut41blttg9axlufp2kgyb6c63biojru0lgpwh94ibw8ef248bn3935l99ozb7yr6sgp4d8cvg4qcssy7xmzz7cjh3gs7di1wtpj9y5dtof3nob7n7jcv5qhj3zjysmonsb7svhubkbuy11wj5cdk93kfrajdcqvgbl5c9181s4z3xthuahadcsnt4t1457w2pvmbvk7z2tg62py34lp0kbkfcefutji71io1z6zmr1d0jkyfskfmh5aqvdfzaahvnyyvldvujmdj5lbyvazlkrbum8h2ubq2c9rpktpxm4j564nmc89paun17c1mxima7k19g9p5goww31cf0glejcixy8rf2gvzb01ge9un3spoflc72hh44b89yh7kymuosl2bsmhu50no27ch2hpsah6m6ba68wuw0ucab3o9oc98oiefxsk62wyo3ycy2wojq64cppurmj6z8vjqcuwxbh3ey6nqajmu4markiboovs6ans3ipdx139gu8eu8bankwxgphcwo88xt8tl6ig3ck5",
"江戸時代のできごとで、":"samcrwbp7nhv4t8o0eovax6e4mvavp8tgw7hqh1s63ypd313r8wc3x79161tgymyazuzv6evzjvdcscudsrvqghwybfwfjtp5nonjd61le3zhh7f1lmo4awaxu2pwb6ydi7btykhoxcqjtw7y3nmk19eab527far3rzmqdls",
"徳川家斉のころ、":"lmm3oc72sn7r2h1asmvkm726g65zxzsj8tcpvuwp4pprtjd11d8afrn52utrwzkgnwbuwf6mww2pzq4fpe4hbibbfjafcgpqst09rwddd9r6625wib4f6668opbm7n3fk46yusjc",
"江戸時代の人物。":"1b61i8kk2d9ah4gx7todbce9oqpxiy56cawfyqy2a3ljo1caxqhgub0az9nyhde5h2dn3m5vlgr4gvlk",
"徳川家斉のころの人物。":"jwgagm7m7zsd8yt622wcmfee",
"江戸時代の":"v83qkup6n1y412wrcfyn2i8m3ona03zqs6muj4anr8qje8mwzw8hgptyqhmrjty5zhnnadru16j3rvsds17eza5zfm6t2r365jqac1gc4t0jgy9yv171uhg8zqs49sg76juibcc1819ff837vr29ujvgm37rqqxoyts6tsujxt61xrp39znnjlrhbv3k7mi9bl0oj2z3n0wjpydh4oo9lyy5n8g5gmm6a2q6prh578hf0jz0goia13ct17kel4ixmj9du6009cyiflbdoffkt4sboyf9q7m2i6bkio0cdjbiss02dkup6vaco4yzyfveqpex8bkakuz6b8cd1bi8s55c6ktce73u1w26jlox9ntzryivfnnd9w2dxbfu8qqa6c2rz5v7yihq3nxt",
"徳川家斉のころの":"aikm8mqi",
"徳川吉宗のころ、":"1m9dcg94036kbb3n",
"松平定信のころの狂歌。":"2amjptef",
"江戸時代のことで、":"vfp2vmvrm29kutzasspnkxjuft2xuvq89jr3ptlvn5cu2358dca35c3z",
"江戸時代に生まれたうた。":"id7pl7wt",
"田沼意次や松平定信のころの人物。":"p779hp5x",
"田沼意次のころの人物。":"brcceyni",
"水野忠邦のころの人物。":"oqndar6w",
"徳川綱吉のころ、":"46ex3xqr8r4vub28emr20ety54fjraqv1k0b3ofh1zc4dkuxxbwpps478o9kvamvdqamqtrk9dgah82f",
"田沼意次のころ、":"cehgz59hyflhbb1r5pqxksx2o587uf38uq9awgy6",
"水野忠邦のころ、":"h99krtd5ofxnzhk9bshr16hpe9n7fc2z",
"江戸時代の終わりごろ、":"61onv3v73e92kv4gfewbgdu6a71g1kf1jtfa3axvw0xq4picigf2ma9ckqstb19b0cmf9glj0p28i32sxb1ow3ygqyc1wc6i6sgk85ow0goglw8r24rohsw1vhxgceoa9b62r8mn0llqr0ddhwxf2jrg969f89tmoniqspde1qtpuo2a87wwq1ea2ivukf4a2nng2xbgty1lqapk2t8s8h3q2idtv97jv8p4it3wp9q9fnwrgm3z44ymmxhxtoqf79v5d0kbpqvm0ekilaxiwr82edcao5uoqszyrwqhi0eqbvfrb459ei8g810q0ziatdl2lhc99e6b8gpiinagbazbl6sprbfx59an047apt8o0t8y5mleuwo4auc4uylgkjrs1dn9okeft00zd69az8rrls6gbodn",
"江戸時代の終わりごろの人物。":"ey4aowdg9d2cv6ep6y993drb63ihxyvzjxqxmjoaxfz14tniovuxrxep",
"幕末の貿易。":"qbnaauk4c6wqbhcr8w6lfxjp4u8ef9o9qehezzelpnq4a4we",
"幕末の":"vhrlzwzhb9nekf14jgyux0u7laznjg5t3833jgtnv3e0mnwqhxz5xipv",
"幕末、":"7thrd7flvt8duqgctny4634y7wvtfyrvji6564j45ybuz4ndyqir0hiq4ctjm35ou05jaohyjizoxsnb2qjauqfgcoxyiq5kx0utbv0j7bpbb8vvqwgb9zb5nqxvkwkubqztyffk8jct2jp8vy0mdcwt6onj8h6i8ufpqda6z89jcy2kstjev8nhvclq7219mefp44xm2wtidu2hx5lpinh660nbctocxfl540u4v3kx1q0b4r0lwxgwvamvkikg0t6k3jxb7onhcfqckrxjshe80fquhkfd8em6n9alab9hjcyh",
"幕末の条約で、":"uuhv0nggtuty8gfi",
"江戸時代の終わりごろの":"jg7p63443z6i8wyqd1oiagjmnsp3dojtmzig02fg4ti9hvwn",
"幕末の人物で、":"bzslm272",
"幕末の港で、":"77q4qnl0",
"原始・古墳時代の":"ubx4ypsqge5etov9xx891n0fb2irh44rkl8mpr7brr8kzsc33a9h0wrgdbkbd8otqvuldsif7p72z2tbwlp7omjimmq4okxc",
"原始・古墳時代のできごとで、":"49bdc7coybwn7d2pdu6fopp62r4ugyd2wqthoqa4667g8l7oxodm1vhvssryklp4",
"原始・古墳時代、":"5mdxcfx8dklwbd47ezk949iyvqw0fcr9g224bewb60k41bfr",
"弥生時代の道具で、":"y3v1ntkx",
"古墳時代のころ、":"7bnym5ncobuvvpil90m6whmg",
"大昔のもの・人。":"hkrcyvt0y9vla31clgvct60z",
"旧石器時代から使われた、":"q3mq50eb",
"縄文時代に広まった、":"e9wrojbge6x5eqt0",
"弥生時代、":"b5nzj93teeowvrj5c2vpidy2pqexig4c",
"弥生〜古墳時代のころ、":"nf8e1ex7",
"古墳時代、":"gnl1vat7aojm09wy",
"飛鳥時代、":"565efwqb1qpm2j1i62safdmdhz3e1cp5x5xvghtaj3lafssvxfqb5cydiuhihnqlv2taagbi3o41kn2gfm0c3oarmysy67awvh7avcj9gdfop659pqfzh3171dcb8zswoczosmic4vm1kxow0ecamy521jgduxnc5m2vh1313apa08vmfc00acbswlq88g54qusdtqdpcnn0jqj1hf7rodjmrm34o9ag29b4022k6aa7ss9g5v6wfbqj0hwa70iv533qmh6s2jo0ulys5egnh1u1l1hhdzv7fcxbdf4tylxd7hgrp7cw9no9r79slao1",
"飛鳥時代の":"3uzkgbd0itqym1ys03pm5aw1eyfaocci9tb0k7sk5z5xr7i51pnart9th1y89xjvvl2y2bac4d5xy2di",
"飛鳥時代のできごとで、":"zd8g591333cnfj2v1pae3xj12ziw0yji2cyo0au2r2o6wijodah4k9em",
"中大兄皇子のころ、":"jvidmda4wygn1i6tmzowzqz1dh3uzk97vz15ui18ezjxzqnbdrtcogf8",
"聖徳太子のころの":"fsnr75hx",
"中大兄皇子のころの":"koj01vnf",
"飛鳥時代の天皇で、":"s2d34wym",
"飛鳥時代の人物。":"mtaay4xu6bof0v1o1700lyxdm878n93f6c6gval1e8eusowa",
"推古天皇のころ、":"ixb5ct74",
"聖徳太子のころ、":"mw2c7cqrkli7pwmlf2si7hhj1o49wxvgy34qw480hu88utgq",
"飛鳥・奈良時代、":"ebsteurgztaz4xtkim0v4m4g",
"奈良時代、":"dw9kszs2jlsb79aredkz0r0ea1eyrbodxvonh21dh3sem1myns1a4vd0cmr3vrqva4qy70bfjo8yb7qnmusheg52k91kebzydg9eohfyf2vqpg3d62b5nhcps890sphs639w1cfh6gxonhf9t5sprs5fap4fx8xfd2ngispotel6f9f5rwci5gmjl42d0yoofsgljod1nml5vzabw8isovmghwqhdm7vei6w4sn4e04m8kjwq016hmydcuaqqb6mbw2cdg1v4esaiw1ok6dga8neqpmkpczxa6d8c6ccjxdl0dxyt3qq7ui9z1hjvwcnyyaiqqd8dvlnm4fwtqpv9qgxtg4g67di3umia1xgbpbfeqpg4lihvhk5s24owfho6e6qwz7slooyqu98vc59m1faob51j35ntka41jtfthhtpcjz6qu9bjlh82ky3jatkrf1gmaezyye9crr",
"奈良時代の":"afllo9syl99molpcvgom8qjcyrldn7hvi2c9zbsrz4okhvaf9ww83vt3im77sylgh0gy7r1n7pm7voodgk6oqwa2m8o6fie1g7y1v8uvfx4ehrzpsrkz3lpxkgxcetu2",
"奈良時代のできごとで、":"lk1pfnahxmkn3avb56pwv2a3dc8ig6dq0vch6v7aoa6srpgxi9crqobo",
"聖武天皇のころ、":"o9fi1lvj8c5vq1l6ubq1v3kbztro3tetv5d7x5tb7d5wpva1sg2t8bmu",
"奈良時代のことで、":"dunstfelqc311jjz",
"奈良時代の人物。":"qa6vs3rux5yrahh8cmxd98j9ah215l4133yks35gx3hxogc8ab8s2l8mi7049ojf",
"奈良時代にまとめられた、":"xpn824du5sqcq99u",
"平安時代、":"a26v29xw51ehbup7q8mo4ypeq0ljhhn52uh58gjyjg0dwrws6wwttbhb4f1cwne0828ptqxbhrb3n3ed02pp3gp7gpm9r60p7n6zzr2flegi130p0uqvrdm1n521w09yvxktteaz72ll9gwt7udcuw4q2a06oktakmwh7x5zepr0wsf43651alhoauwji778qk1e4t3suac6ybpar9cjapp0sr83un6a8ebj7b8zbyodcxzsffdl1ffhl9oe32sh2uwzp767dxysi5wmujcogu7gj4h04oh0z1dtv9gbjl3p4jgiqvl57p9bhu2u1tmhdy6m313xezaicwg091dpy5zeyfff1z5vvehvng7183n1zaa3x1tzzhhnt4vk8lfyffk8bgl3p8814ltikxldcom0kjblj98pqg1otr4veax1vg59s3d4v8hpjrjfeddapsdw59t5klrixs9b7vw2j5sxhks5u70etk77zxdllpd7navpjkcvbk7jg9n2jhxfjogx728tjjg8pzo5",
"平安時代の":"5o0ikmuwua1fah66jseek0ki3em9ri3dyy5clzev4par0222qfeyqo2wfcz2b48fpmldl7lpnsui8vyuxzkf7dt5kxoydnzp38esf6gj",
"平安時代のできごとで、":"1uz1g3i4v0n7ju79rhwb1j1vzq3thjdl29g3d05xlcwuum8qgz3v6mbc1nwb1rcf",
"藤原道長のころの":"tfu03icn",
"平清盛のころ、":"3ihz8p4g",
"平安時代の文学の問題。":"tgcnje4j",
"平安時代の仏教で、":"5r1vkvao",
"平安時代の人物。":"4ihdyy0kg57ruzycivxrqydq9ye0cmse884cgl0qtelkvf6jwpzih4iriyt3ufvs",
"桓武天皇のころ、":"i6sctjz1h4lkpbi7vvxm3gan",
"白河上皇のころ、":"ii641vfp5baxqnps",
"藤原道長のころ、":"u5thel7uxmp8xwdj6yfuin86mykkw6t6",
"鎌倉時代のできごとで、":"dwwbmwusayulxdivl7w27a9fmba7qc8cfspmqltkjvr0bv0hjwsbfrrb7ar1t60b",
"12世紀の終わりごろ、":"uu295oo1",
"鎌倉時代のころの":"52vrkfcq",
"鎌倉時代のころの人物。":"fnbc55m30o41xtnd",
"源頼朝のころ、":"793hjg5v0c5lpw39",
"北条時宗のころ、":"egfbxeh98ejd3lzrah74tvt5az5hkjp6rx0bptu9",
"明治時代、":"aoc2weou5t56imfazd0tkgx8xaa9n5915dqz1s7rjw155yn1x05hdic1b3kbimte85sy5oevlpp8nc33osd6rh3dfajgs0621qeqv9r5bj9x6ij0pjf0h4ajp37seoicx68ckiv2rmlm5rsbf6v7uyvwbbrz0flkqt4cfjzr2yg6b3wfyboi86mgpra2zk3xib30g3omltqmiotadeboetw2rfsceaas941cov5ss262cuiipxzy6js8rtrr3051dswjuva8yxixzbmn8uc3gy5qzaz27f7dnw6oklvmgacej2a9mg0jfcl72awcgg8uy6d68bl0duafz5lpybnbghdupd741ohvyfjyavjaqa47q32coxfeob7eb68q7lepfxck4n2279l21mw5r5656zgsxkb4gud0rino720f90unj9kdd19dmowe0sqf3xf316y3p99lifpbr4ubiavrryipgs05ve4nvf0xgg2o8sefo5imbmw7xf9bjzcy3qrvuvj478mxokftxk4fbkjhnr0v2w81zbtlewywuk460rb0aido0vf1k2f0ig5l38rncydg3d6zfp21tt31gg1jt2s3vox5kpwgsttqz35zmuh9ndzjw8g3lpujwctuexru2rn2hcv15xjajamp7dkxca9mc5qekhbejs4isrw8g46mvmk1jn72u3g2riiq9hmxgk9qdn5pf6ko7597ailu41u6bbbzb3i5z8mex61dghgq1nyxlns2zarprvz3qg0suiyw5hu9u2faagjyfee5aazkeiiu0ta4t1ef5crzkwo3z9nj8y2srxhhkjsp0c4wfnuxhxfjcsb30mz4",
"明治時代の":"nqh1tfchf2w7o36ayr8lwiemc708e8yohxjngak4bsus623w7zhy3axx04mgs7zojbi8odqm1a8aaeqei1v9u3zchwxduxfc1osw94m9oshsyblic3veq3fkb9g7mubugkk4jvj5pn8wennk3587wynautq31mt5513zvw1vwi378ydqgh6fda9780zybzet61nn239s",
"明治時代のできごとで、":"6gk2o63gm3tbh3u9aki0mz42e2dm9lhfdqe52u9aclle0qacabmqrndrs920vfzjw8t9iog0wajbcj7wxivvvd8lasbgo7bo",
"明治時代のことで、":"hqqo2iyu",
"明治時代の人物。":"djj0dj991wkb9oczgrtc8msyrqywxaprgolc4mriso2kkiliv78xtqdxz7vtufiw",
"第一次世界大戦の前後のこと。":"uxml7cyn70c4akyqsekkyx4k1yp25exttdsw7b5tz95y6by0jm45qkduqngmx4g5yz5qdjmjfuqne6gcr7tw4mjwl29uyctw",
"第一次世界大戦のこと。":"1nzepwrl9owrrpmptphkh7kxr6f32pwi1tfsgnw0mfw012gftn0ruzew",
"大正時代の":"dg81v5v36amx45zmhgn1iwn4jn4fo9jg7ezje74yezl07dc5wqpjpv0dscclf8777cj9yhps0l4xl57bgyvvqzswotl35u8pz6377bpf0bn3nae3bv0d04t2ms9odl3d1z90s2f2g826bj9b",
"大正時代、":"poqoni8v7lpkzhmtx16u7c8pi0wsc402cdm2hgc9tz5neok6hsvi0q6irot4ldoxxu4gwqtmpqo97wapgtaget8k8k6ha08c8gf1urfwlfniqyl2o25i2tv2m3o37c9x1ujmr0r5l0ofkbtyjx0y0dxuud42y0ucryqg5svjp5kgv59toppzz88fqlc151hda35cpgs3eqpkxbhf7cx5erbitf0go9saqfsqpl65lfui63le3heek3q4azpn7xylyh4aiwrkt1f5td6zoaq48mv6jmfve38ccsi61flvg60o7a9zlk7ei9065l10kupsghbs67soifox46eo43uwrwgh",
"大正時代のできごとで、":"46scjlgd0yrf4vfwj1m3pfqn3i347ka739kmis6i9e0aol4k08lx3s1d",
"大正時代の人物。":"19zb6bbkmrlmhh9fqzgltyc3hp1849bm",
"大正時代のころの人物。":"rwujqkt2",
"昭和の戦争の時代、":"pv9wlhmn5967dbbdeqkk8mdg70lvhs0xjymmy1zcd9dh2l62fjvbgva6oq2fcdworxhxtitz4rmkhy9jlgju3ubpw25vma4m19r7i4008up4riava4wraycawsk36o4o02cazc8be1gqiage3ucqbawpgep1fcn38e7mer32enlrx5orvux0ucc8wrsg4kb27eikzpap9wxygxze69arzosda93qvgin7998zslt0o45zjcxotaffrax473ft7szel3eedbyf8q8l641tni05dyxujdu86eoz7arslkukxbkibs2lecfliu7n0rwsxi2ab42u2lc7la0qo7eo5dah73b6wm4eg7euqv2qo06fiopsgbstwwfrevpxuht3vtd8dr4mnkmhkt1vebxey5y77l7kpfnjp25lf1m8hvu1uqo700dprecno47y6nqateguxtvsufs",
"昭和の戦争の時代の":"zvfc5fkdn9bakx8e2xa4sqskozkn0kzowsugzjjnppok7ojreenipg9r9y9vkz82dg4ahi87ewqpvx2b81cojc03gto4b57r2gk3whyg42xc2zzkanoz71i1",
"昭和の戦争の時代のできごとで、":"yyqez675u9darwaluydaklwcdz391s5h7frnush2q0awhwxfjsyt0dtehqc8d4klpq9pqbpi",
"昭和の戦争の時代のことで、":"y2nypgtp",
"昭和の戦争の時代の人物。":"egq1f3o7j69qnszz8615egqk4kgoxp9d",
"戦後、":"yj2o3j6x9smc0tk61dd90g5iuex4fm3922uzadm004ahfg1hrmhvo3h4ugz6nz1jb8efbuvf9frzktzs9k4xut3k5rikypz4vethjqtbju47hqufpkya4o8edlbe6rbktfjan1672ttddg0v9cbgok5ig39vfatzu9pwv8h3x1262eh8qjyhgp0494p7xp5hup8szohnuolky494v8coy5kk783jugxi6jazxrv9rze2xi3v41e4a9gaxn04fut3doo08bm2nv7esaca3s0esdg001dadv1lfr38ae1qdbts2yza55xg8le0cm70wpt488m2c15gy371iens5a4918u9k2yc58wlomthccl8nbf576y5rlts0jqy8gmemg04if7l6i9sifowwk5yoldja3codvfnbkaj548i7cgpb1vy3olv",
"戦後の":"3gr6f175qgp02q50isvi8cumtogdtpzf2g2gip8oxgvs2bbg9h5zcisgdt6jmxwy68vzbgbzazecejjs048mumqkykekrmrho2ga7ebr96uz9b6d22bntfpzf1cscchkl2hn8l1cio2kkt7m",
"戦後のできごとで、":"u3yxqn5ciwtad0opgqvsemb2u2igrs47kzzx9r0vla25k89oemwmn8x950d9pdbxezhqlrkt",
"戦後のことで、":"005crq5l",
"戦後の人物。":"q2t06tq6",
"戦後にできた、":"tppsvtub",
"5世紀ごろにつくられた古墳。":"k6tsf6tn",
"旧石器・縄文時代に使われた、":"u69ev7y1",
"米づくりが広まる前の時代、":"7qw9yp0w",
"5世紀ごろにつくられた、":"idc9kxok",
"大昔の人がくらしたあとで、":"b8bfgeya",
"1世紀に中国の皇帝からさずけられた、":"045hw8mo",
"持統天皇のころ、":"a0ubm8co",
"8世紀のはじめ、":"edc93svl",
"8世紀のはじめにできた、":"np5681ze",
"奈良時代の日本にも品物が伝わってきた、":"481p6w32",
"奈良時代のころ、":"k7n6kqyo",
"奈良・平安時代、":"vw73v7h1",
"平安時代のはじめに活やくした役職。":"7fe3yp44",
"平安時代に栄えた、":"d8yq9ott",
"平安時代の終わりごろ、":"ddssdlv5cygs9zbdab5y0cswr5746bjc",
"平安時代のはじめ、":"mzggk88iae0ecpfk",
"平安時代の物語。":"99u1drfl",
"鎌倉・室町時代、":"bje9doex",
"12〜13世紀、":"yrvun8gj",
"鎌倉時代のころ、":"j80yfxjx",
"14世紀、":"46zcl9cj",
"足利義政のころ、":"zr1rclgu7l3darqc5kn8b46bznbq3m1d",
"室町時代のころ、":"axra8882f5drqd52",
"足利義満のころ、":"cuplsohu",
"豊臣秀吉のころから使われた、":"bi6725tg",
"織田信長や豊臣秀吉のころ、":"rrf1my42",
"安土桃山時代〜江戸時代のはじめに整えられた、":"kqz9u2f0",
"織田信長のころ、":"ulu3vr4x0czovlunm8s0435g",
"豊臣秀吉のころ、":"uxmi9673",
"徳川家光のころ、":"ecmqt1w7",
"徳川氏が将軍だった時代、":"ihdih6l9",
"田沼意次や松平定信のころ、":"zdxv55md",
"松平定信のころ、":"a4g48agen0fcejca",
"江戸時代の後半、":"bssw0bs2",
"江戸時代の一揆の":"6w1t9p5zgx6a3fpf",
"幕末の貿易の":"gb81tze1vs1frlgninoi6y9mi2clilwa",
"明治〜大正時代、":"dgvm3nvzan22rlnd",
"明治時代のころ、":"wujylmod",
"明治時代の終わりごろから日本が力をのばした、":"rrf6eai2",
"明治時代のはじめ、":"t6930bym",
"明治〜昭和のはじめ、":"64i0u2jq",
"昭和の時代、":"8zr3hr65e8qexumh",
"昭和のはじめ、":"0pyca2ly",
"昭和の":"lfo3sh9qjk19x5t74q7lxagzfhezajf0amkbavrole4fl99j",
"戦後の憲法の考え。":"mo77fpyl",
"高度経済成長のころ、":"x86nhi19s2jra7o84eg393kvotyxnkh3b5v4xlu3yin1i9xg",
"高度経済成長のころの":"iuquloxdu76vlndle27pih7u"}/*表おわり*/, M = {};
  function strip(t) { return String(t == null ? "" : t).replace(/<br>👉 答え：＿＿$/, "").replace(/<[^>]+>/g, "").replace(/^この説明にあてはまる言葉は？　/, "").replace(/\s+/g, " ").trim(); }
  function hash(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return ("000000" + (a >>> 0).toString(36)).slice(-5) + ("000000" + (b >>> 0).toString(36)).slice(-3); }
  Object.keys(T).forEach(function (w) { for (var i = 0; i < T[w].length; i += 8) M[T[w].substr(i, 8)] = w; });
  function key(st, q) {
    var ask = strip(st.ask || st.q);
    if (st.type === "sort") return ask + "：" + st.bins.map(strip).join("・") + "：" + strip(q[0]);
    if (st.type === "match") return ask + "：" + strip(q[0]) + "＝" + strip(q[1]);
    if (st.type === "flow") return q.items.map(strip).join("→");
    if (st.type === "type" && !q.cloze && !q.q) return ask + "：" + strip((q.hints || [])[0]);
    var t = strip(q.cloze || q.q);
    /* 「どっちが先？」のように、問題文がどれも同じものは選択肢で見分ける */
    return !t || /^(どっちが先？|なかまはずれはどれ？)/.test(t) ? (t || ask) + "：" + (q.opts || []).map(strip).join("／") : t;
  }
  function lead(st, q) { return M[hash(key(st, q))] || ""; }

  /* 画面：問題のカードが出たら、問題文の前に足す */
  function now() { /* いま出ている問題 */
    var st = S && APP.stages[S.si]; if (!st) return null;
    var q = st.type === "sort" ? st.items[S.sq[S.sk]] : st.type === "match" ? st.pairs[0] : st.type === "flow" ? st.qs[S.qk] : st.type === "map" ? st.qs[S.mq[S.qk]] : st.qs ? st.qs[S.qs[S.qk]] : null;
    return q ? { st: st, q: q } : null;
  }
  function put(card) {
    if (card.querySelector(".jd")) return;
    var c = now(); if (!c) return; var w = lead(c.st, c.q); if (!w) return;
    var el, s = document.createElement("span"); s.className = "jd"; s.textContent = w;
    if (c.st.type === "sort" || c.st.type === "match") { /* 「1 / 5　どの教え？」の「どの教え？」の前 */
      el = card.querySelector(".small"); var t = el && el.firstChild; if (!t || t.nodeType !== 3) return;
      var k = t.data.indexOf(strip(c.st.ask)); if (k < 0) return; el.insertBefore(s, k ? t.splitText(k) : t); return;
    }
    el = c.q.cloze && !c.q.k && card.querySelector(".cloze") || card.querySelector(".q");
    if (el) el.insertBefore(s, el.firstChild);
  }
  function start() {
    var a = document.getElementById("app"); if (!a || !window.MutationObserver) return;
    function run() { try { a.querySelectorAll(".card:not(.prevfb)").forEach(function (c) { if (c.querySelector(".q,.itemcard,.mcols")) put(c); }); } catch (e) { } }
    new MutationObserver(run).observe(a, { childList: true }); run();
  }
  if (typeof document !== "undefined") { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start(); }
  return { key: key, hash: hash, lead: lead };
})();
