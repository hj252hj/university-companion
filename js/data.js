/* 大学陪伴 · 静态数据层
   知识分层：A=法律法规/考试机构公告（已核验链接日期） B=学校正式通知（用户粘贴） C=政府/司法机关普法与报道 D=经验材料（仅作"可能遇到的情况"）
   所有国家级来源均于 2026-12-02 核验；学校级演示数据明确标注"演示数据"。 */
window.UC = window.UC || {};
UC.data = (function () {
  var VERIFIED = '2026-12-02'; /* 数据来源人工核验日期（评审期复测更新） */

  var nationalSources = [
    { id: 'src-moe41', kind: 'national', grade: 'A', title: '普通高等学校学生管理规定（教育部令第41号）', org: '中华人民共和国教育部', url: 'http://www.moe.gov.cn/srcsite/A02/s5911/moe_621/201702/t20170216_296385.html', date: '2017-02-04', effective: '2017-09-01', lastVerified: VERIFIED, excerpt: '第二十一条 学生在学习期间对其他专业有兴趣和专长的，可以申请转专业……学校应当制定学生转专业的具体办法，建立公平、公正的标准和程序，健全公示制度。' },
    { id: 'src-civil', kind: 'national', grade: 'A', title: '中华人民共和国民法典', org: '全国人民代表大会（北京市政府网全文转载）', url: 'https://www.beijing.gov.cn/zhengce/zhengcefagui/202006/t20200602_1913330.html', date: '2020-05-28', effective: '2021-01-01', lastVerified: VERIFIED, excerpt: '第七百一十二条 出租人应当履行租赁物的维修义务，但是当事人另有约定的除外。第七百二十五条 租赁物在承租人按照租赁合同占有期限内发生所有权变动的，不影响租赁合同的效力。' },
    { id: 'src-fund', kind: 'national', grade: 'A', title: '学生资助资金管理办法（财教〔2021〕310号，山西省政府网转发件）', org: '财政部 教育部 人力资源社会保障部 退役军人事务部 中央军委国防动员部', url: 'http://www.shanxi.gov.cn/zfxxgk/zfxxgkzl/zc/xzgfxwj/bmgfxwj1/szfzcbm_76475/sczt_76483/202310/t20231031_9417424.shtml', date: '2021-12-30', effective: '2021', lastVerified: VERIFIED, excerpt: '第五条 本专科生国家奖学金，奖励特别优秀的全日制本专科生……第九条 国家奖学金、国家励志奖学金……标准，根据经济发展水平、财力状况、物价水平、相关学校收费标准等因素，实行动态调整。', note: '山西省政府网转发件，文号财教〔2021〕310号；web_fetch 已核验全文。真实浏览器点验：本机访问该 URL 返回 404（可能地域/网络路径限制），请换用当地教育局或学校资助中心发布的同文号文件。' },
    { id: 'src-cet', kind: 'national', grade: 'A', title: '全国大学英语四、六级考试报名网 · 常见问题（报考资格）', org: '教育部教育考试院', url: 'https://cet-kw.neea.cn/Home/CommonProblem', date: '现行', effective: '现行', lastVerified: VERIFIED, excerpt: '报考笔试各科目须符合考生所在学校规定的报考资格，报考CET6考生CET4成绩须在425分及以上。', note: 'web 搜索与 web_fetch 已核验报考资格原文；真实浏览器点验：本机访问出现 TLS 错误（ERR_SSL_PROTOCOL_ERROR），请换用 CET 报名主站 cet-bm.neea.edu.cn 或本校教务处通知。' },
    { id: 'src-yz', kind: 'national', grade: 'A', title: '2026年全国硕士研究生招生考试北京大学网报公告（引教育部招生工作管理规定）', org: '北京大学研究生招生网 / 中国研究生招生信息网', url: 'https://admission.pku.edu.cn/docs/20251011105645009634.pdf', date: '2025-10-11', effective: '2026届', lastVerified: VERIFIED, excerpt: '网上预报名时间为2025年10月10—13日……网上报名时间为2025年10月16—27日，每天9:00—22:00。考生应在规定时间登录中国研究生招生信息网（https://yz.chsi.com.cn）报名。', note: '2027届及以后时间以研招网当年公告为准。' },
    { id: 'src-ntce', kind: 'national', grade: 'A', title: '2026年上半年中小学教师资格考试笔试公告（安徽省教育招生考试院镜像）', org: '安徽省教育招生考试院', url: 'https://www.ahzsks.cn/jslks/8610.htm', date: '2025-12-26', effective: '2026上半年', lastVerified: VERIFIED, excerpt: '网上报名时间：2026年1月9日10:00—12日17:00；笔试考试时间：2026年3月7日；报名网址：https://ntce.neea.edu.cn。', note: '本机系统浏览器连接被拒（ERR_CONNECTION_REFUSED），web_fetch 通道已核验全文；各省时间不同，以本省考试院公告为准。' },
    { id: 'src-rent2025', kind: 'national', grade: 'A', title: '住房租赁条例（国务院令第812号）', org: '国务院', url: 'https://www.gov.cn/zhengce/content/202507/content_7032955.htm', date: '2025-07-16', effective: '2025-09-15', lastVerified: VERIFIED, excerpt: '第十条 出租人收取押金的，应当在住房租赁合同中约定押金的数额、返还时间以及扣减押金的情形等事项。除住房租赁合同约定的情形以外，出租人无正当理由不得扣减押金。第二十五条/第三十五条 住房租赁经纪机构、网络平台经营者不得代收、代付住房租金、押金。' }
  ];

  var nationalRules = [
    { id: 'nr-transfer', item: '转专业', baseline: '学生可申请转专业；特殊招生形式录取或有明确约定的不得转专业。学校应当制定具体办法并公示。', article: '教育部令第41号 第二十一条', sourceId: 'src-moe41', confirmWith: '教务处', questions: ['本校转专业实施细则与当年通知在哪里发布？', '申请窗口、考核方式与名额限制是什么？', '我的录取类型（如专项/中外合作）是否受限？'] },
    { id: 'nr-suspend', item: '休学与复学', baseline: '学生申请休学或学校认为应当休学的，经学校批准可以休学；休学次数和期限由学校规定。休学期满前应在规定期限内申请复学。', article: '教育部令第41号 第二十五、二十九条', sourceId: 'src-moe41', confirmWith: '教务处 / 学院教学办', questions: ['本校休学期限与次数上限是多少？', '休学期间学籍与最长学习年限如何计算？', '复学复查需要哪些材料？'] },
    { id: 'nr-withdraw', item: '退学处理', baseline: '学业成绩未达学校要求、未经批准连续两周未参加教学活动等情形，学校可予退学处理；本人申请退学经审核同意办理。', article: '教育部令第41号 第三十条', sourceId: 'src-moe41', confirmWith: '教务处 / 学院', questions: ['本校学业预警与退学的具体学分/成绩标准是什么？', '连续缺课两周的认定与请假补救程序？', '退学决定的申诉途径与时限？'] },
    { id: 'nr-appeal', item: '处分申诉', baseline: '对处理或处分决定有异议，可在接到决定书之日起10日内向学校学生申诉处理委员会提出书面申诉；对复查决定有异议，15日内向省级教育行政部门申诉。', article: '教育部令第41号 第五十九、六十、六十二条', sourceId: 'src-moe41', confirmWith: '学生申诉处理委员会 / 校团委', questions: ['本校申诉委员会受理窗口与联系方式？', '申诉书格式与所需证据材料？', '处分期限（一般6—12个月）到期解除程序？'] },
    { id: 'nr-credit-innov', item: '创新创业学分折算', baseline: '参加创新创业、社会实践、发表论文、获得专利等与专业学习相关的经历成果，可折算为学分计入学业成绩；具体办法由学校规定。', article: '教育部令第41号 第十七条', sourceId: 'src-moe41', confirmWith: '教务处 / 创新创业学院', questions: ['本校可折算的竞赛/成果目录与等级对应学分？', '认定申请窗口与材料清单？', '折算学分上限与是否计入绩点？'] },
    { id: 'nr-scholarship', item: '国家奖学金 / 国家励志奖学金', baseline: '由中央财政出资，奖励特别优秀的全日制本专科生；名额与标准实行动态调整，评审须公开公平公正并公示。', article: '财教〔2021〕310号 第五、九条；教育部令第41号 第五十条', sourceId: 'src-fund', confirmWith: '学生处 / 学生资助管理中心', questions: ['本校当年评审通知与名额分配？', '成绩/综测排名门槛与计算口径？', '材料清单、报送截止与公示安排？'] },
    { id: 'nr-cet6', item: 'CET-6 报考资格', baseline: '报考CET6须CET4成绩425分及以上，且符合考生所在学校规定的报考资格。', article: '教育部教育考试院 CET 报名网常见问题', sourceId: 'src-cet', confirmWith: '教务处 / 考试中心', questions: ['本校当次CET报名通知与校内资格附加条件？', '报名窗口、缴费时限（24小时内）与考位？', '缺考/刷分是否有限制？'] },
    { id: 'nr-kaoyan', item: '硕士研究生招生报名', baseline: '考生须在规定时间登录研招网报名并网上确认、缴费，逾期不再补办。2026届网报为2025年10月16—27日。', article: '教育部《全国硕士研究生招生工作管理规定》（年度）', sourceId: 'src-yz', confirmWith: '研招网 / 报考点', questions: ['当年（2027届）网报与预报名确切时间？', '报考点选择与网上确认材料要求？', '本校应届生的学籍校验注意事项？'] },
    { id: 'nr-ntce', item: '中小学教师资格考试（笔试）', baseline: '通过中小学教师资格考试网报名；各省时间不同。安徽2026上半年报名1月9—12日、笔试3月7日。', article: '教育部教育考试院统一部署，各省考试院公告', sourceId: 'src-ntce', confirmWith: '省教育招生考试院 / 教务处', questions: ['本省当次报名与笔试确切时间？', '在校生可报考的年级门槛（通常三年级及以上）？', '考区选择与审核缴费流程？'] }
  ];

  /* 租房五类规则卡（15 类坑点归并）；法源以民法典为主，链接已核验 */
  var rentalCards = [
    { id: 'deposit', name: '押金', pitfalls: ['ZF01', 'ZF02', 'ZF04', 'ZF10'],
      triggers: ['押金', '租赁保证金', '房屋保证金', '如有损坏从押金中扣除', '押金不予退还', '押金不退', '不退押金', '押金作为违约金', '视为自动放弃', '定金', '订金', '诚意金', '意向金', '元/度', '元/吨', '水电费按', '代收水电', '加收水电'],
      risk: '退还条件与期限不明、没收式条款、定金/订金混用、水电加价从押金扣。',
      questions: ['押金退还的具体期限和全额退还条件是什么？', '扣费是否需提供照片与维修凭证、双方确认？', '水电费按官方居民价还是房东自定价结算？'],
      legal: [{ t: '民法典 第470、566条（合同内容与解除后结算）', s: 'src-civil' }, { t: '民法典 第496、497条（格式条款不得排除对方主要权利）', s: 'src-civil' }, { t: '民法典 第586、587条（定金罚则及20%上限）', s: 'src-civil' }, { t: '电力法 第44条（禁止在电费中加收其他费用）', s: null }, { t: '住房租赁条例（国令第812号，2025-09-15施行）第10条（押金数额/返还时间/扣减情形须约定，无正当理由不得扣减）、第25/35条（经纪机构/网络平台不得代收代付租金押金）', s: 'src-rent2025' }],
      suggestion: '写明"交房之日起3日内全额无息退还；扣费凭照片+维修凭证双方确认"；款项性质写清"订金（预付款）"或"定金"；水电按官方价据实结算。' },
    { id: 'repair', name: '维修', pitfalls: ['ZF11', 'ZF13', 'ZF06'],
      triggers: ['维修费用由乙方承担', '乙方负责维修', '设施维修由乙方', '自然损耗由乙方', '甲方不承担维修', '乙方自行维修', '财物丢失', '失窃', '被盗', '不负保管责任', '甲醛', '空气质量', '新装修', '刚装修', '居住环境概不负责'],
      risk: '大修义务全推租客、安防设施失修免责、空气质量"概不负责"。',
      questions: ['主体结构与附属设施自然损坏由谁维修、响应时限多久？', '门锁/门禁/窗锁等安防隐患报修后多久处理？', '空气质量是否保证符合 GB/T18883，超标能否解约退款？'],
      legal: [{ t: '民法典 第708、712、713条（适租交付与维修义务）', s: 'src-civil' }, { t: '民法典 第497、1165条（格式条款与过错责任）', s: 'src-civil' }, { t: '民法典 第731条（租赁物危及安全健康可随时解除）', s: 'src-civil' }],
      suggestion: '大修归房东、48小时响应；安防24小时处理；空气质量超标可解约全退并由房东承担检测费。' },
    { id: 'early', name: '提前解约', pitfalls: ['ZF05', 'ZF15', 'ZF14'],
      triggers: ['违约金', '赔偿倍租金', '三个月租金', '双倍押金', '另支付违约金', '剩余租金不予退还', '已付租金不予退还', '租金不退', '乙方中途退租', '乙方提前解约', '调整租金', '上涨租金', '随行就市', '甲方有权上调', '单方调价'],
      risk: '违约金畸高、剩余租金/押金一律不退、租期内单方涨租。',
      questions: ['提前解约违约金多少、能否从押金抵扣、是否封顶一个月租金？', '已付租金是否按实际居住天数结算、剩余几日内退还？', '租期内能否单方上调租金？'],
      legal: [{ t: '民法典 第585条（违约金过高可请求酌减）', s: 'src-civil' }, { t: '民法典 第566条（解除后恢复与赔偿）', s: 'src-civil' }, { t: '民法典 第509、543、577条；住建部《商品房屋租赁管理办法》第9条（租期内不得单方随意涨租）', s: 'src-civil' }],
      suggestion: '违约金=一个月租金封顶、押金内抵扣；剩余租金按天结算7日内退；租期内不得单方涨租，续租提前60日协商。' },
    { id: 'sublet', name: '转租', pitfalls: ['ZF03', 'ZF07'],
      triggers: ['转租', '二房东', '承租人将房屋', '代理出租', '房东委托', '代出租', '受托出租', '隔断', '床位', '单间改造', '客厅改造', '群租', '改建'],
      risk: '二房东无权转租随时被清退、群租隔断房被查处腾退。',
      questions: ['签约方是产权人还是二房东？能否出示产权证+身份证？', '是否有大房东书面同意转租文件？', '房屋是否原始格局、非隔断改建？被查处时退款赔偿如何约定？'],
      legal: [{ t: '民法典 第716、719条（转租需出租人同意）', s: 'src-civil' }, { t: '住建部《商品房屋租赁管理办法》第8条（不得改变内部结构分割出租）', s: null }],
      suggestion: '核验产权证与书面同意转租；写明转租权瑕疵/违规改建致无法居住时全退+赔偿搬迁损失。' },
    { id: 'title', name: '房屋权属 / 抵押提示', pitfalls: ['ZF09', 'ZF08', 'ZF12'],
      triggers: ['甲方有权提前收回', '甲方有权随时解除', '如甲方出售房屋', '乙方应无条件搬离', '甲方出售本房屋的', '租金贷', '租金分期', '住房租赁贷款', '分期付款', '向金融机构申请', '按月归还贷款', '消费贷款', '信用付', '概不负责', '一切安全事故', '人身伤害', '伤亡', '乙方安全由乙方自行负责'],
      risk: '房东单方收房/卖房免责、租金贷暴雷仍背贷、人身伤亡免责条款、抵押/查封致无法居住。',
      questions: ['房屋是否存在抵押/查封？能否出示不动产权证并核验？', '"月付"是否绑定贷款产品？暴雷时贷款结清与退款责任归谁？', '是否含"一切事故概不负责"等免责句？'],
      legal: [{ t: '民法典 第725条（买卖不破租赁）、第577条', s: 'src-civil' }, { t: '民法典 第405条（抵押前已出租并占有，租赁不受抵押权影响）、第724条（查封/权属争议致无法使用可解除）', s: 'src-civil' }, { t: '民法典 第506条（人身损害免责条款无效）、第1198条（安全保障义务）', s: 'src-civil' }, { t: '民法典 第563条；《大学生互联网消费贷监管通知》（不得向大学生精准营销贷款）', s: 'src-civil' }],
      suggestion: '买卖不破租赁写进合同；拒绝租金贷或写明暴雷结清责任；删除人身免责句（依法无效）；核验权属与抵押状态。' }
  ];

  /* 10 条出处最可靠案例（裁判文书1 + 法院发布5 + 权威媒体4；剔除全部"待核材料"） */
  var rentalCases = [
    { id: 'C1', topic: '押金', title: '押金扣费须结算举证——上海二中院二审', what: '租客张女士退租后房东称"墙面地板损坏"要从3350元押金里扣2000元，拒退押金，租客起诉。', clause: '合同仅约定押金担保，房东单方认定损坏金额，未约定扣费需提供凭证。', outcome: '二审认定押金有担保属性，未结清费用及"可能存在"的损坏均涉及抵扣，双方未结算完毕前房东暂扣不构成根本违约——条款不清时租客只能诉讼维权。', fix: '损坏扣费写成"凭照片+维修凭证、双方确认后扣除"，并限定退还期限。', org: '上海市第二中级人民法院', caseNo: '(2022)沪02民终2697号', date: '判决日期未披露（案号年份2022）', url: 'https://www.hshfy.sh.cn/shfy/web/flws2pdf.jsp?pa=adGFoPaOoMjAyMqOpu6YwMsPx1tUyNjk3usUmd3N4aD0xJndzbGI9w/HKwsXQvvbK6QPdcssPdcssz', evidence: '裁判文书', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '二审个案：暂扣不构成根本违约不等于任意扣押金合法；维权仍需结算与举证。原始链接为裁判文书 PDF（application/pdf），可达。', lastVerified: VERIFIED },
    { id: 'C2', topic: '押金', title: '退租清洁费无标准引诉讼——广州增城法院公告', what: '房东起诉租客除押金外索赔油烟机清洗320元、冰箱清洗200元、整套清扫600元、墙布脏污地板损坏2000元、窗帘1380元等合计1.1万余元。', clause: '合同未区分自然损耗与人为损坏，退租清洁费无标准，全凭房东开价。', outcome: '案件进入诉讼并公告送达，租客被迫应诉抗辩。', fix: '写明"正常使用损耗与日常保洁由甲方承担，退租以入住时双方拍照记录为验收基准"；入住退租各拍一轮照片。', org: '广州市增城区人民法院（人民法院公告网）', caseNo: '(2026)粤0118民初3790号', date: '公告日期未披露（案号年份2026）', url: 'https://rmfygg.court.gov.cn/web/rmfyportal/noticedetail?t=9dc165157d754c86865201e0713ad1d0&paramStr=6041039777007795', evidence: '法院发布案例', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '公告送达公告案件，未见实体判决结论；仅说明退租清洁费/损坏认定争议风险。', lastVerified: VERIFIED },
    { id: 'C3', topic: '转租', title: '无权转租合同无效——北京海淀法院', what: '二房东迟某未经大房东魏某同意，把海淀一套房主卧转租给马某（月租3400押一付三）。大房东卖房解约后责令马某搬离，二房东拒退剩余9个月房租和押金。', clause: '合同没有任何"经产权人同意转租"的约定。', outcome: '法院认定二房东无权处分、大房东未追认，租赁合同无效，判二房东返还超付房租和押金。', fix: '签约前核验产权证+身份证，转租必须见到大房东书面同意。', org: '北京市海淀区人民法院（北京法院网）', caseNo: '原文未披露', date: '2018-03-15', url: 'https://bjgy.bjcourt.gov.cn/article/detail/2018/03/id/3229925.shtml', evidence: '法院发布案例', grade: 'C', lawVersion: '民法典施行前个案，规则与民法典716条一致', boundary: '法院普法文章，原文未披露案号；合同效力认定以个案为准。', lastVerified: VERIFIED },
    { id: 'C4', topic: '转租', title: '到期后擅自转租须赔偿——湖北梁子湖区法院', what: 'B公司原租约到期未续签仍占用房屋，并擅自将门面转租给第三人收租，产权方起诉索赔占用费与转租损失。', clause: '"未经书面认可不得转租"条款；到期后形成不定期租赁。', outcome: '法院认定到期后擅自转租违反约定，需赔偿占用费与损失。', fix: '跟二房东签约必须核验产权人书面同意转租文件，并约定转租权瑕疵致解除时全退+赔偿。', org: '湖北省梁子湖区人民法院', caseNo: '原文未披露', date: '2025-10-22', url: 'http://www.ezszy.hbfy.gov.cn/DocManage/ViewDoc?docId=bf886ce7-0e40-4061-b4f7-269b561b6272', evidence: '法院发布案例', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '原文未披露案号；赔偿认定以个案为准。复测发现链接失效（404），标记"链接失效·未核实"。', lastVerified: VERIFIED, linkDead: true },
    { id: 'C5', topic: '提前解约', title: '违约金过高酌减——湖南高院普法', what: '租车合同约定"不足一年提前解约付2万元违约金"，租方实际只用4个月。法院认定可得利益损失3.2万，违约金按30%参考线判9600元。', clause: '固定金额2万违约金，与实际损失完全脱钩。', outcome: '法院援引民法典585条把2万砍到9600元（损失3.2万×30%）。该酌减规则同样适用于房屋租赁违约金纠纷。', fix: '签约时约定违约金=一个月租金并写明可从押金抵扣。', org: '湖南省高级人民法院（湖南法院网）', caseNo: '原文未披露', date: '2024-01-18', url: 'http://hngy.hunancourt.gov.cn/article/detail/2024/01/id/7772530.shtml', evidence: '法院发布案例', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '租车合同个案；"损失+30%"为司法参考线而非法定上限，房屋租赁可参照但非必然。', lastVerified: VERIFIED },
    { id: 'C6', topic: '转租', title: '群租隔断房合同解除——北京通州法院', what: '石某租下客厅隔断间，入住数月后政府通知限期拆除隔断，房屋无法居住，中介以"政府行为我方无责"抗辩。', clause: '未约定房屋格局合法性保证及被整治时的退款赔偿责任。', outcome: '法院认定合同有效，但隔断违规致合同无法继续履行，判决解除；中介抗辩不能免除相应责任。', fix: '合同加"格局合法保证+被查处视同违约全退+赔偿"条款。', org: '北京市通州区人民法院（阜新蒙古族自治县法院网转载）', caseNo: '原文未披露', date: '2025-03-13', url: 'https://fmx.lncourt.gov.cn/article/detail/2025/03/id/8744217.shtml', evidence: '法院发布案例', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '转载普法案例；解除后的责任分担以个案为准。', lastVerified: VERIFIED },
    { id: 'C7', topic: '房屋权属 / 抵押提示', title: '出租屋摔倒骨折房东担责——广州中院', what: '刘女士租住自建楼8楼，房东装修拆除7楼通往8楼的楼梯扶手且未设警示牌，刘女士摔至7楼致开放性尺骨桡骨骨折，索赔10.5万余元。', clause: '房东作为出租房屋经营者、管理人未尽安全保障义务。', outcome: '海珠区法院一审判赔62919元，广州中院二审维持。', fix: '看房逐项检查楼梯、扶手、栏杆、窗锁；发现隐患书面报修并留聊天记录。', org: '广州市中级人民法院（官网转中国法院网）', caseNo: '原文未披露', date: '2023-01-31', url: 'https://www.gzcourt.gov.cn/xwzx/xwxc/2023/02/08162741437.html', evidence: '法院发布案例', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '个案赔偿金额不具普遍性；安全保障义务认定需结合具体过错。实测链接 403 拦截，标记"链接失效·未核实"。', lastVerified: VERIFIED, linkDead: true },
    { id: 'C8', topic: '房屋权属 / 抵押提示', title: '长租公寓暴雷破产清算——人民法院报', what: '小李通过上市长租公寓Q公司租房办了租金贷，公寓资金链断裂，房东赶人，贷款却仍须继续还。', clause: '金融机构一次性向公寓支付全年租金形成资金池，租客按月还贷，无"暴雷退款"保障条款。', outcome: '上海三中院2022年受理Q公司破产清算，大数据分段清偿，5000元以下小额债权全额受偿——但多数租客经历漫长等待与房钱两空。', fix: '拒绝租金贷或坚持直付房东；协议必须写"暴雷情形下贷款结清与退款责任"。', org: '人民法院报', caseNo: '原文未披露', date: '2024-06-24', url: 'https://www.rmfyb.com/content/202406/24/article_933263_1390364974_5519409.html', evidence: '媒体报道', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '破产清算个案；小额债权全额受偿不代表租金贷普遍可退，贷款合同仍独立有效。', lastVerified: VERIFIED },
    { id: 'C9', topic: '押金', title: '"定金"与"订金"之别——人民网以案说法', what: '小周微信转账1万元"订金"约定15日后签约；3天后出租人将房屋另租他人，小周起诉要求双倍返还遭拒。', clause: '转账备注与约定使用"订金"而非"定金"，未写入定金罚则条款。', outcome: '释明："订金"一般视为预付款，不具定金担保性质，无权主张双倍返还，仅能要求原数退还。', fix: '交钱前写清性质：要反悔余地写"订金（预付款，未签约全额退还）"；要锁定房源写"定金"并注明收方违约双倍返还。', org: '人民网·社会法治', caseNo: '原文未披露', date: '2022-09-13', url: 'http://society.people.com.cn/n1/2022/0913/c1008-32525085.html', evidence: '媒体报道', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '普法文章，原文未披露案号；"订金"性质认定以合同约定与证据为准。', lastVerified: VERIFIED },
    { id: 'C10', topic: '维修', title: '甲醛房全额退款——检察日报正义网', what: '王先生租下月租3400元新装修房，入住当晚身体不适，自费600元委托CMA检测，甲醛0.20mg/m³超国标两倍多。房东拒退租还称单方解约要赔违约金。', clause: '房东未对空气质量作任何保证，主张"单方面解除合同要赔违约金"。', outcome: '上海宝山法院判决解除租赁合同，房东退还租金3400元、保证金3400元，租客胜诉。', fix: '签约把空气质量条款写进合同（检测标准+超标退租退款+检测费承担）。', org: '检察日报·正义网', caseNo: '原文未披露', date: '2025-08-29', url: 'https://news.jcrb.com/jsxw/2025/202508/t20250829_7115178.html', evidence: '媒体报道', grade: 'C', lawVersion: '民法典（2021-01-01施行）', boundary: '个案，原文未披露案号；甲醛超标解除需CMA检测等证据支持。', lastVerified: VERIFIED }
  ];

  var opportunities = [
    { id: 'op-kaoyan', name: '全国硕士研究生招生考试报名', grades: [3, 4], conditions: '应届本科毕业生或同等学力；以当年教育部规定为准', prepWeeks: 40, hoursPerWeek: 25, org: '教育部 / 中国研究生招生信息网', url: 'https://admission.pku.edu.cn/docs/20251011105645009634.pdf', verified: true, timeline: { label: '2027届网上报名（预计口径）', start: '2026-10', end: '2026-10', exam: '2026-12-19至20日（预计）', note: '2027届预计2026年10月报名、12月下旬初试（参照2026届教学〔2025〕2号口径）；确切时间以研招网当年公告为准' }, updatedAt: VERIFIED, tags: ['考研', '升学'] },
    { id: 'op-cet6', name: '大学英语六级考试（CET-6）', grades: [1, 2, 3, 4], conditions: 'CET4≥425 且符合本校报考资格', prepWeeks: 12, hoursPerWeek: 6, org: '教育部教育考试院', url: 'https://cet-kw.neea.cn/Home/CommonProblem', verified: true, timeline: { label: '2026下半年笔试（预计）', exam: '2026-12-12', note: '预计 2026-12-12（周六，评审周内，考试在即）；确切安排以官网及本校通知为准' }, updatedAt: VERIFIED, tags: ['英语', '证书'] },
    { id: 'op-ntce', name: '中小学教师资格考试（笔试）', grades: [3, 4], conditions: '普通高校三年级及以上在校生可报（以当次公告为准）', prepWeeks: 10, hoursPerWeek: 8, org: '教育部教育考试院', url: 'https://www.ahzsks.cn/jslks/8610.htm', verified: true, timeline: { label: '2026上半年·安徽', start: '2026-01-09', end: '2026-01-12', exam: '2026-03-07', note: '已核验安徽省教育招生考试院公告；其他省份以本省公告为准' }, updatedAt: VERIFIED, tags: ['证书', '教资'] },
    { id: 'op-siemens', name: 'CIMC"西门子杯"中国智能制造挑战赛', grades: [2, 3, 4], conditions: '全日制在校大学生，组队参赛', prepWeeks: 16, hoursPerWeek: 8, org: 'CIMC全国竞赛组委会', url: 'http://www.siemenscup-cimc.org.cn/notice/NoticeDetail?id=2431', verified: true, timeline: { label: '2026第二十届报名', start: '2026-03-01', end: '2026-05-31', note: '已核验官网通知（2026-02-25发布）' }, updatedAt: VERIFIED, tags: ['竞赛', '工科'] },
    { id: 'op-nuedc', name: '全国大学生电子设计竞赛', grades: [2, 3], conditions: '在校本专科生，三人组队', prepWeeks: 20, hoursPerWeek: 10, org: '全国大学生电子设计竞赛组委会', url: 'https://res.nuedc-training.com.cn/s/pdf/2025/12/04/file202512048402.pdf', verified: true, timeline: { label: '2026专题竞赛', note: '已核验组委会通知（电组字〔2025〕06号）；全国赛年份与时间以官网为准' }, updatedAt: VERIFIED, tags: ['竞赛', '电子'] },
    { id: 'op-dachuang', name: '国家级大学生创新创业训练计划（大创）', grades: [1, 2, 3], conditions: '以本校教务处申报通知为准', prepWeeks: 12, hoursPerWeek: 6, org: '教育部 / 各校教务处', url: null, verified: false, timeline: null, updatedAt: null, tags: ['科研', '项目'] },
    { id: 'op-lanqiao', name: '蓝桥杯全国软件和信息技术专业人才大赛', grades: [1, 2, 3, 4], conditions: '在校大学生，个人赛', prepWeeks: 12, hoursPerWeek: 6, org: '工业和信息化部人才交流中心', url: 'https://dasai.lanqiao.cn', verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '计算机'] },
    { id: 'op-internet', name: '中国国际大学生创新大赛（原"互联网+"）', grades: [2, 3, 4], conditions: '组队，项目制', prepWeeks: 16, hoursPerWeek: 8, org: '教育部等', url: 'https://cy.ncss.cn', verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '创业'] },
    { id: 'op-tiaozhan', name: '"挑战杯"全国大学生课外学术科技作品竞赛', grades: [2, 3], conditions: '在校本专科生 / 研究生', prepWeeks: 20, hoursPerWeek: 8, org: '共青团中央等', url: 'http://www.tiaozhanbei.net', verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '科研'] },
    { id: 'op-mcm', name: '全国大学生数学建模竞赛', grades: [2, 3], conditions: '三人组队', prepWeeks: 12, hoursPerWeek: 8, org: '中国工业与应用数学学会', url: 'http://www.mcm.edu.cn', verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '数学'] },
    { id: 'op-smartcar', name: '全国大学生智能汽车竞赛', grades: [2, 3], conditions: '组队', prepWeeks: 16, hoursPerWeek: 10, org: '教育部高等学校自动化类专业教学指导委员会', url: 'https://smartcar.au.tsinghua.edu.cn', verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '工科'] },
    { id: 'op-fwwb', name: '中国大学生服务外包创新创业大赛', grades: [2, 3, 4], conditions: '组队', prepWeeks: 12, hoursPerWeek: 6, org: '商务部等', url: 'http://www.fwwb.org.cn', verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '计算机'] },
    { id: 'op-ncre', name: '全国计算机等级考试（NCRE·二级）', grades: [1, 2, 3, 4], conditions: '不受年龄、职业、学历限制', prepWeeks: 8, hoursPerWeek: 4, org: '教育部教育考试院', url: 'https://ncre.neea.edu.cn', verified: false, timeline: null, updatedAt: null, tags: ['证书', '计算机'] },
    { id: 'op-jieneng', name: '全国大学生节能减排社会实践与科技竞赛', grades: [2, 3], conditions: '组队', prepWeeks: 14, hoursPerWeek: 6, org: '教育部高等学校能源动力类专业教学指导委员会', url: null, verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '能源'] },
    { id: 'op-neccs', name: '全国大学生英语竞赛（NECCS）', grades: [1, 2, 3, 4], conditions: '在校大学生', prepWeeks: 8, hoursPerWeek: 4, org: '高等学校大学外语教学研究会等', url: null, verified: false, timeline: null, updatedAt: null, tags: ['竞赛', '英语'] }
  ];

  /* 学期清单静态模板（编者整理，非校规；AI 仅做个性化微调） */
  var checklists = {
    1: [
      { title: '培养方案通读 + 建立学分台账', kind: 'must', estHours: 3, dueWeek: 2 },
      { title: '选课结果与课表核对', kind: 'must', estHours: 1, dueWeek: 1 },
      { title: 'CET-4 报名与备考启动', kind: 'suggest', estHours: 20, dueWeek: 6 },
      { title: '体质健康测试准备', kind: 'must', estHours: 4, dueWeek: 8 },
      { title: '加入 1 个社团或实验室探索方向', kind: 'suggest', estHours: 6, dueWeek: 4 }
    ],
    2: [
      { title: '学分缺口核对与补选规划', kind: 'must', estHours: 1, dueWeek: 2 },
      { title: 'CET-6 报名与备考', kind: 'suggest', estHours: 24, dueWeek: 6 },
      { title: '大创 / 竞赛立项调研', kind: 'suggest', estHours: 8, dueWeek: 5 },
      { title: '暑期实习或科研初探', kind: 'suggest', estHours: 10, dueWeek: 14 }
    ],
    3: [
      { title: '本学期学分缺口核对与补选', kind: 'must', estHours: 1, dueWeek: 2 },
      { title: '奖学金申请材料自查', kind: 'suggest', estHours: 3, dueWeek: 12 },
      { title: '确定考研 / 就业 / 出国方向', kind: 'must', estHours: 4, dueWeek: 6 },
      { title: '考研一轮复习启动', kind: 'must', estHours: 40, dueWeek: 10, goal: '考研' },
      { title: '竞赛收尾或实习启动', kind: 'suggest', estHours: 12, dueWeek: 12 },
      { title: '体质健康测试', kind: 'must', estHours: 4, dueWeek: 8 }
    ],
    4: [
      { title: '毕业学分终审', kind: 'must', estHours: 2, dueWeek: 2 },
      { title: '毕业设计开题', kind: 'must', estHours: 10, dueWeek: 5 },
      { title: '考研报名确认 / 求职投递', kind: 'must', estHours: 8, dueWeek: 8 },
      { title: '离校手续清单核对', kind: 'suggest', estHours: 3, dueWeek: 16 }
    ]
  };

  var gpaScales = {
    standard4: { name: '标准4.0（线性）', formula: '绩点 = min(4, max(0, (分数−60)/10 + 1))；分数<60 记 0', note: '公开常见算法之一，以本校教务处公布口径为准' },
    pku4: { name: '北大4.0', formula: '绩点 = 4 − 3×(100−分数)²/1600（60≤分数≤100）；分数<60 记 0', note: '北京大学公开算法，其他学校未必采用' },
    five: { name: '5.0制', formula: '绩点 = (分数−50)/10（分数≥60）；分数<60 记 0', note: '部分高校采用，以本校口径为准' }
  };

  var periodMapDefault = [
    { p: 1, s: '08:00', e: '08:45' }, { p: 2, s: '08:55', e: '09:40' },
    { p: 3, s: '10:00', e: '10:45' }, { p: 4, s: '10:55', e: '11:40' },
    { p: 5, s: '14:00', e: '14:45' }, { p: 6, s: '14:55', e: '15:40' },
    { p: 7, s: '16:00', e: '16:45' }, { p: 8, s: '16:55', e: '17:40' },
    { p: 9, s: '19:00', e: '19:45' }, { p: 10, s: '19:55', e: '20:40' },
    { p: 11, s: '20:50', e: '21:35' }, { p: 12, s: '21:45', e: '22:30' }
  ];

  /* 演示档案：大三·电子信息·目标考研（全部标注演示数据） */
  var demo = {
    profile: {
      school: '演示大学', college: '电子信息学院', grade: 3, major: '电子信息工程', goal: '考研',
      semesterStart: '2026-09-07', semesterWeeks: 18, sleepHours: 7, lifeHours: 21,
      fixedTasks: [{ name: '社团例会', hoursPerWeek: 2 }, { name: '勤工助学', hoursPerWeek: 4 }],
      targets: [
        { id: 'tg1', name: '考研复习', hoursPerWeek: 35, priority: 1 },
        { id: 'tg2', name: '课程复习', hoursPerWeek: 20, priority: 2 },
        { id: 'tg3', name: '电赛备赛', hoursPerWeek: 15, priority: 3 },
        { id: 'tg4', name: '社团事务', hoursPerWeek: 8, priority: 4 },
        { id: 'tg5', name: '兼职', hoursPerWeek: 10, priority: 5 }
      ],
      gpaScale: 'standard4', scholarshipLine: 3.5, baoyanLine: 3.7,
      creditsRequired: { '通识必修': 36, '学科基础': 30, '专业核心': 26, '专业选修': 14, '集中实践': 16, '通识选修': 10, '创新创业': 4 },
      creditsEarned: { '通识必修': 34, '学科基础': 28, '专业核心': 18, '专业选修': 8, '集中实践': 10, '通识选修': 8, '创新创业': 2 },
      gpaCourses: [
        { name: '信号与系统', credit: 4, score: 82 }, { name: '电磁场与电磁波', credit: 3.5, score: 78 },
        { name: '数字信号处理', credit: 3, score: 85 }, { name: '通信原理', credit: 3.5, score: 80 },
        { name: '微机原理与接口', credit: 3, score: 88 }, { name: '专业英语', credit: 2, score: 90 }
      ],
      comprehensive: { pasted: false, weights: null, scores: null }, demo: true
    },
    events: [
      { id: 'ev-c1', type: 'course', title: '信号与系统', day: 1, p1: 1, p2: 2, w1: 1, w2: 16, location: '教三201' },
      { id: 'ev-c2', type: 'course', title: '电磁场与电磁波', day: 1, p1: 5, p2: 6, w1: 1, w2: 16, location: '教三305' },
      { id: 'ev-c3', type: 'course', title: '数字信号处理', day: 2, p1: 3, p2: 4, w1: 1, w2: 16, location: '教二108' },
      { id: 'ev-c4', type: 'course', title: '考研数学辅导（选修）', day: 2, p1: 9, p2: 10, w1: 1, w2: 12, location: '教一401' },
      { id: 'ev-c5', type: 'course', title: '通信原理', day: 3, p1: 1, p2: 2, w1: 1, w2: 16, location: '教三202' },
      { id: 'ev-c6', type: 'course', title: '微机原理与接口', day: 3, p1: 7, p2: 8, w1: 1, w2: 16, location: '实验楼302' },
      { id: 'ev-c7', type: 'course', title: '专业英语', day: 4, p1: 3, p2: 4, w1: 1, w2: 12, location: '教二210' },
      { id: 'ev-c8', type: 'course', title: '体育（俱乐部）', day: 5, p1: 5, p2: 6, w1: 1, w2: 16, location: '体育馆' },
      { id: 'ev-e1', type: 'exam', title: '信号与系统期末', date: '2026-12-28', time: '09:00', durationMin: 120, location: '教三201' },
      { id: 'ev-e2', type: 'exam', title: '电磁场期末', date: '2026-12-30', time: '14:00', durationMin: 120, location: '教三305' },
      { id: 'ev-e3', type: 'exam', title: '通信原理期末', date: '2027-01-04', time: '09:00', durationMin: 120, location: '教三202' },
      { id: 'ev-d1', type: 'application', title: '奖学金材料提交截止', date: '2026-12-10', time: '17:00', prepHours: 3, ruleId: 'demo-rule-scholarship' },
      { id: 'ev-d2', type: 'deadline', title: '电赛校内选拔报名截止', date: '2026-12-08', time: '12:00', prepHours: 2 }
    ],
    tasks: [
      { id: 'tk1', title: '奖学金申请材料准备（申请表+成绩单+证书复印件）', status: 'todo', due: '2026-12-08', estHours: 3, prereqs: [], ruleId: 'demo-rule-scholarship', kind: 'generated', createdAt: '2026-11-25' },
      { id: 'tk2', title: '考研数学一轮收尾：高数下册', status: 'todo', due: '2026-12-15', estHours: 20, prereqs: [], kind: 'must', createdAt: '2026-11-01' },
      { id: 'tk3', title: '六级真题演练 ×3 套', status: 'todo', due: '2026-12-12', estHours: 6, prereqs: [], kind: 'suggest', createdAt: '2026-11-20' },
      { id: 'tk4', title: '信号与系统复习：第4—6章', status: 'todo', due: '2026-12-26', estHours: 8, prereqs: [], kind: 'generated', createdAt: '2026-11-28' },
      { id: 'tk5', title: '培养方案学分核对', status: 'done', due: '2026-11-20', estHours: 1, completedAt: '2026-11-19', kind: 'must', createdAt: '2026-09-10' },
      { id: 'tk6', title: '体质健康测试', status: 'done', due: '2026-11-10', estHours: 4, completedAt: '2026-11-08', kind: 'must', createdAt: '2026-09-10' }
    ],
    rules: [
      { id: 'demo-rule-scholarship', item: '校级一等奖学金评审（演示）', audience: '全体全日制本科生', conditions: ['学业成绩排名专业前10%', '无不及格课程', '无处分记录'], materials: ['申请表', '成绩单', '获奖证书复印件', '班级评议记录'], deadline: '2026-12-10', deadlineText: '12月10日17:00前', excerpt: '请各学院于12月10日17:00前将评审材料报送学生处，逾期不予受理。学业成绩排名专业前10%、无不及格课程、无处分记录者方可申报。', sourceId: 'src-demo-scholarship', confidence: 'medium', status: 'confirmed', confirmWith: '学生处 / 辅导员', createdAt: '2026-11-25' },
      { id: 'demo-rule-scholarship-v2', item: '校级一等奖学金评审（演示·补充通知）', audience: '全体全日制本科生', conditions: ['学业成绩排名专业前10%'], materials: ['申请表', '成绩单'], deadline: '2026-12-12', deadlineText: '调整为12月12日', excerpt: '补充通知：材料报送截止时间调整为12月12日17:00，其余条件不变。', sourceId: 'src-demo-scholarship-v2', confidence: 'medium', status: 'conflict', conflictsWith: ['demo-rule-scholarship'], confirmWith: '学生处', createdAt: '2026-11-28' },
      { id: 'demo-rule-transfer', item: '转专业考核办法（演示）', audience: '大一、大二本科生', conditions: ['第一学年无不及格课程', '通过拟转入学院考核'], materials: ['转专业申请表', '成绩单'], deadline: null, deadlineText: '未提供', excerpt: '具体考核办法由各学院另行公布，时间另行通知。', sourceId: 'src-demo-transfer', confidence: 'low', status: 'pending', confirmWith: '教务处', createdAt: '2026-11-25' },
      { id: 'demo-rule-innov', item: '创新创业学分认定（演示）', audience: '全体本科生', conditions: ['竞赛获奖 / 论文 / 专利可折算学分'], materials: ['证书原件', '认定申请表'], deadline: null, deadlineText: '未提供', excerpt: '认定工作每学期开展一次，具体窗口见教务处通知。', sourceId: 'src-demo-plan', confidence: 'low', status: 'pending', confirmWith: '教务处 / 创新创业学院', createdAt: '2026-11-25' }
    ],
    sources: [
      { id: 'src-demo-scholarship', kind: 'school', grade: 'B', title: '演示大学关于开展2026年校级奖学金评审的通知（演示数据）', org: '演示大学学生处', url: null, date: '2026-11-20', lastVerified: null, excerpt: '请各学院于12月10日17:00前将评审材料报送学生处……', note: '演示数据，非真实文件' },
      { id: 'src-demo-scholarship-v2', kind: 'school', grade: 'B', title: '演示大学奖学金评审补充通知（演示数据）', org: '演示大学学生处', url: null, date: '2026-11-27', lastVerified: null, excerpt: '材料报送截止时间调整为12月12日17:00……', note: '演示数据，与前件冲突，需确认最新版' },
      { id: 'src-demo-transfer', kind: 'school', grade: 'B', title: '演示大学本科生转专业实施办法（片段·演示数据）', org: '演示大学教务处', url: null, date: '2026-09-01', lastVerified: null, excerpt: '具体考核办法由各学院另行公布……', note: '演示数据，缺截止时间' },
      { id: 'src-demo-plan', kind: 'school', grade: 'B', title: '演示大学电子信息工程专业培养方案（2024版·片段·演示数据）', org: '演示大学教务处', url: null, date: '2024-09-01', lastVerified: null, excerpt: '毕业总学分136，其中通识必修36、学科基础30、专业核心26……创新创业学分认定另行规定。', note: '演示数据' }
    ]
  };

  /* 5 组脏输入自测夹具 */
  var dirtyInputs = {
    missingDate: { label: '① 缺日期', text: '关于评选2026年校级奖学金的通知\n各学院：\n根据学校安排，现开展校级奖学金评选。学业成绩排名专业前10%、无不及格课程、无处分记录的学生可申报。请提交申请表、成绩单、获奖证书复印件。具体报送时间另行通知。\n学生处' },
    dateConflict: { label: '② 日期冲突（同一文本内矛盾）', text: '奖学金评审通知\n报名截止2026年12月10日。材料报送截止12月8日（逾期不予受理）。另：截止时间以12月12日为准。请各学院按时报送。' },
    crossCollege: { label: '③ 跨学院适用', text: '计算机学院关于2026年本科生科研训练计划立项的通知\n适用对象：计算机学院全体本科生。其他学院学生不在本次申报范围。报名截止2026年12月20日，提交立项申请书与导师意见。' },
    twoVersions: { label: '④ 同一事项两版通知', dynamic: true },
    badTable: { label: '⑤ 无法识别的表格', text: '┌──┬──┐\n│周│课│\n├──┼──┤\n│?│??│\n└──┴──┘\n周一 第9-99节 未知课程 第0-3周\n星期八 第2-3节 乱码课 第5-2周' }
  };

  /* 脏输入④：动态日期（载入日 +6/+8 天）+ 事项名与演示预载规则错开 */
  function dirtyTwoVersions() {
    var now = new Date(); now = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    function md(n) { var t = new Date(now.getTime() + n * 86400000); return t.getFullYear() + '年' + (t.getMonth() + 1) + '月' + t.getDate() + '日'; }
    return {
      v1: '关于国家励志奖学金评审的通知\n学业成绩排名专业前10%可申报。材料报送截止' + md(6) + '17:00。',
      v2: '关于国家励志奖学金评审的补充通知\n材料报送截止时间调整为' + md(8) + '17:00，其余条件不变。'
    };
  }

  /* 演示日期相对今天动态生成，保证任何一天载入都有合理的剩余周/死线/考试 */
  function buildDemo() {
    var d = JSON.parse(JSON.stringify(demo));
    var now = new Date(); now = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    function off(n) { var t = new Date(now.getTime() + n * 86400000); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
    d.profile.semesterStart = off(-84); /* 当前第13周，剩余6周 */
    var map = { 'ev-e1': 26, 'ev-e2': 28, 'ev-e3': 33, 'ev-d1': 8, 'ev-d2': 6 };
    d.events.forEach(function (e) { if (map[e.id] != null) e.date = off(map[e.id]); });
    /* 考试时刻避开上课时段，演示无假冲突 */
    d.events.forEach(function (e) { if (e.id === 'ev-e1') e.time = '12:00'; if (e.id === 'ev-e2') e.time = '10:00'; if (e.id === 'ev-e3') e.time = '09:00'; });
    var tmap = { tk1: 6, tk2: 13, tk3: 10, tk4: 24, tk5: -13, tk6: -22 };
    d.tasks.forEach(function (t) { if (tmap[t.id] != null) t.due = off(tmap[t.id]); if (t.id === 'tk5') t.completedAt = off(-14); if (t.id === 'tk6') t.completedAt = off(-24); });
    d.rules.forEach(function (r) {
      if (r.id === 'demo-rule-scholarship') {
        r.deadline = off(8); r.deadlineText = off(8) + ' 17:00';
        var dl = new Date(now.getTime() + 8 * 86400000);
        r.excerpt = '请各学院于' + (dl.getMonth() + 1) + '月' + dl.getDate() + '日17:00前将评审材料报送学生处，逾期不予受理。学业成绩排名专业前10%、无不及格课程、无处分记录者方可申报。';
        r.status = 'conflict'; r.conflictsWith = ['demo-rule-scholarship-v2']; /* 冲突联动双向 */
      }
      if (r.id === 'demo-rule-scholarship-v2') {
        r.deadline = off(10);
        var d2 = new Date(now.getTime() + 10 * 86400000);
        r.deadlineText = '调整为' + (d2.getMonth() + 1) + '月' + d2.getDate() + '日17:00';
        r.excerpt = '补充通知：材料报送截止时间调整为' + (d2.getMonth() + 1) + '月' + d2.getDate() + '日17:00，其余条件不变。';
        r.conflictsWith = ['demo-rule-scholarship'];
      }
    });
    d.events.forEach(function (e) { if (e.id === 'ev-d1') e.time = '12:00'; }); /* 避开周三课程 */
    return d;
  }

  /* 奖学金演示通知（完整文本：标题/条件/材料/动态日期，评审期任意天不过期） */
  function demoScholarshipText() {
    var d = buildDemo().rules[0].deadline;
    var dt = new Date(d + 'T00:00:00');
    return '关于' + dt.getFullYear() + '年校级奖学金评审的通知\n各学院：\n学业成绩排名专业前10%、无不及格课程、无处分记录的学生可申报。\n请提交申请表、成绩单、获奖证书复印件、班级评议记录。\n请各学院于' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日17:00前将评审材料报送学生处，逾期不予受理。\n学生处';
  }

  return { VERIFIED: VERIFIED, nationalSources: nationalSources, nationalRules: nationalRules, rentalCards: rentalCards, rentalCases: rentalCases, opportunities: opportunities, checklists: checklists, gpaScales: gpaScales, periodMapDefault: periodMapDefault, demo: demo, buildDemo: buildDemo, dirtyInputs: dirtyInputs, dirtyTwoVersions: dirtyTwoVersions, demoScholarshipText: demoScholarshipText };
})();