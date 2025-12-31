/**
 * 更新协议内容
 * 运行方式: npx ts-node -r tsconfig-paths/register src/seeds/update-agreements.ts
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';

// 用户服务协议内容
const userServiceContent = `
<h2>T2 Education 用户服务协议</h2>
<p><strong>版本号：</strong>1.0.0</p>
<p><strong>生效日期：</strong>2024年1月1日</p>
<p><strong>更新日期：</strong>2024年1月1日</p>

<hr/>

<h3>导言</h3>
<p>欢迎您使用 T2 Education 医学在职考研在线学习平台（以下简称"本平台"或"我们"）。在您注册成为本平台用户之前，请您仔细阅读本《用户服务协议》（以下简称"本协议"）的全部内容。<strong>如果您不同意本协议的任何条款，请您立即停止注册及使用本平台服务。</strong></p>
<p>本协议是您与 T2 Education 之间关于使用本平台各项服务的法律协议。点击"同意"或以其他方式确认接受本协议，即表示您已充分阅读、理解并同意接受本协议的全部内容。</p>

<h3>第一条 定义与解释</h3>
<p><strong>1.1 "本平台"</strong>指 T2 Education 医学在职考研在线学习平台，包括但不限于网站（域名为 t2education.com）及相关移动应用程序。</p>
<p><strong>1.2 "用户"</strong>指注册、登录、使用本平台服务的个人，包括学员用户和访客用户。</p>
<p><strong>1.3 "服务"</strong>指本平台向用户提供的各项在线教育服务，包括但不限于题库练习、错题管理、AI智能评估、学习数据分析等功能。</p>
<p><strong>1.4 "积分"</strong>指用户在本平台购买的虚拟权益凭证，用于解锁和使用平台付费功能。</p>
<p><strong>1.5 "内容"</strong>指本平台提供的所有题目、解析、学习资料、视频、音频、图片、文字等信息。</p>

<h3>第二条 服务内容</h3>
<p><strong>2.1 核心服务</strong></p>
<ul>
  <li><strong>题库答题：</strong>提供医学各科目（内科学、外科学、妇产科学、儿科学等）的在线练习题库，支持随机抽题、按科目练习等模式。</li>
  <li><strong>错题管理：</strong>自动收集用户答错的题目，形成个人错题集，支持错题回顾和针对性练习。</li>
  <li><strong>AI智能评估：</strong>基于用户答题数据，通过人工智能技术分析用户薄弱知识点，提供个性化学习建议。</li>
  <li><strong>学习统计：</strong>记录用户学习轨迹，提供答题正确率、学习时长、进步曲线等数据统计。</li>
</ul>
<p><strong>2.2 服务调整</strong></p>
<p>本平台有权根据业务发展需要，随时调整、增加或减少服务内容，并通过平台公告、站内消息等方式提前通知用户。因服务调整给用户造成的影响，本平台将按照合理方式予以处理。</p>

<h3>第三条 账户注册与管理</h3>
<p><strong>3.1 注册条件</strong></p>
<ul>
  <li>您必须是具有完全民事行为能力的自然人。若您是未满18周岁的未成年人，请在监护人的指导和同意下完成注册。</li>
  <li>您应当使用真实、准确、合法的信息进行注册，不得冒用他人信息或使用虚假信息。</li>
</ul>
<p><strong>3.2 账户安全</strong></p>
<ul>
  <li>您应妥善保管账户信息和密码，不得将账户转让、出租、借用给他人使用。</li>
  <li>因您个人原因导致账户被盗用、密码泄露等造成的损失，由您自行承担。</li>
  <li>如发现账户被盗用或存在其他安全问题，请立即通知本平台，我们将协助您采取必要措施。</li>
</ul>
<p><strong>3.3 账户注销</strong></p>
<p>您有权申请注销账户。账户注销后，您的学习记录、积分余额等数据将被清除且无法恢复，请谨慎操作。</p>

<h3>第四条 用户行为规范</h3>
<p><strong>4.1 合法使用</strong></p>
<p>您在使用本平台服务时，应遵守中华人民共和国相关法律法规，不得利用本平台从事任何违法违规活动。</p>
<p><strong>4.2 禁止行为</strong></p>
<p>您不得实施以下行为：</p>
<ul>
  <li>发布、传播违法、违规、淫秽、暴力、恐怖、欺诈等不良信息；</li>
  <li>侵犯他人知识产权、隐私权、肖像权等合法权益；</li>
  <li>以任何方式复制、下载、传播、销售本平台的题目、解析等教学内容；</li>
  <li>使用任何自动化程序、脚本、爬虫等方式获取本平台数据或干扰本平台正常运行；</li>
  <li>利用技术手段绕过本平台的访问控制、安全机制或付费限制；</li>
  <li>对本平台进行反向工程、反编译、反汇编等操作；</li>
  <li>冒充本平台工作人员或其他用户；</li>
  <li>其他违反法律法规或本协议规定的行为。</li>
</ul>
<p><strong>4.3 违规处理</strong></p>
<p>如您违反上述规定，本平台有权采取警告、限制功能、暂停服务、封禁账户等措施，并保留追究法律责任的权利。</p>

<h3>第五条 知识产权</h3>
<p><strong>5.1 平台权利</strong></p>
<p>本平台的所有内容，包括但不限于文字、图片、音频、视频、软件、程序代码、界面设计、商标、标识等，均受中华人民共和国著作权法、商标法、专利法等法律法规的保护，归本平台或相关权利人所有。</p>
<p><strong>5.2 有限许可</strong></p>
<p>本平台仅授予您个人、非商业性、不可转让、不可转授权的有限使用许可，用于您个人学习目的。未经本平台书面授权，您不得以任何方式使用本平台内容。</p>
<p><strong>5.3 用户内容</strong></p>
<p>您在本平台发布的内容（如笔记、评论等），您应保证拥有相应的知识产权或已获得合法授权。本平台有权在平台内展示、使用您发布的内容，但不改变您对原创内容的知识产权。</p>

<h3>第六条 免责声明</h3>
<p><strong>6.1 服务中断</strong></p>
<p>因下列原因导致服务中断或无法正常使用，本平台不承担责任：</p>
<ul>
  <li>系统升级、维护、检修期间；</li>
  <li>电信设备故障、网络故障等；</li>
  <li>地震、洪水、台风等自然灾害；</li>
  <li>战争、动乱、政府行为、法律法规变化等不可抗力；</li>
  <li>黑客攻击、计算机病毒等网络安全事件；</li>
  <li>您的设备、网络或操作不当等原因。</li>
</ul>
<p><strong>6.2 内容准确性</strong></p>
<p>本平台尽力确保题库内容的准确性和时效性，但不对内容的绝对正确性作出保证。题目答案和解析仅供参考，不构成考试结果的承诺。</p>
<p><strong>6.3 学习效果</strong></p>
<p>本平台提供学习工具和资源，但不保证用户必然通过考试或达到特定学习效果。学习效果取决于用户个人的努力程度、基础水平等多种因素。</p>

<h3>第七条 协议的变更与终止</h3>
<p><strong>7.1 协议变更</strong></p>
<p>本平台有权根据法律法规变化及业务需要修订本协议。修订后的协议将在平台公布，重大变更将以显著方式通知用户。如您不同意修订后的协议，请停止使用本平台服务。</p>
<p><strong>7.2 服务终止</strong></p>
<p>在下列情况下，本平台有权终止对您的服务：</p>
<ul>
  <li>您违反本协议的约定；</li>
  <li>您的账户长期未登录使用（超过2年）；</li>
  <li>本平台基于业务调整决定停止服务；</li>
  <li>法律法规规定的其他情形。</li>
</ul>

<h3>第八条 法律适用与争议解决</h3>
<p><strong>8.1</strong> 本协议的订立、生效、解释、执行及争议解决均适用中华人民共和国法律（不含港澳台地区法律）。</p>
<p><strong>8.2</strong> 因本协议产生的争议，双方应友好协商解决。协商不成的，任何一方可向本平台所在地有管辖权的人民法院提起诉讼。</p>

<h3>第九条 联系方式</h3>
<p>如您对本协议有任何疑问，或需要举报违规行为、投诉建议，请通过以下方式联系我们：</p>
<ul>
  <li><strong>客服邮箱：</strong>support@t2education.com</li>
  <li><strong>客服电话：</strong>400-XXX-XXXX（工作日 9:00-18:00）</li>
  <li><strong>在线客服：</strong>平台内"帮助与反馈"功能</li>
</ul>

<hr/>
<p><em>本协议最终解释权归 T2 Education 所有。</em></p>
`;

// 隐私政策内容
const privacyPolicyContent = `
<h2>T2 Education 隐私政策</h2>
<p><strong>版本号：</strong>1.0.0</p>
<p><strong>生效日期：</strong>2024年1月1日</p>
<p><strong>更新日期：</strong>2024年1月1日</p>

<hr/>

<h3>引言</h3>
<p>T2 Education 医学在职考研在线学习平台（以下简称"本平台"或"我们"）深知个人信息对您的重要性，并会尽全力保护您的个人信息安全可靠。我们致力于维持您对我们的信任，恪守以下原则保护您的个人信息：<strong>权责一致原则、目的明确原则、选择同意原则、最少必要原则、确保安全原则、主体参与原则、公开透明原则</strong>。</p>
<p>本隐私政策将帮助您了解：</p>
<ul>
  <li>我们如何收集和使用您的个人信息</li>
  <li>我们如何使用 Cookie 和同类技术</li>
  <li>我们如何共享、转让、公开披露您的个人信息</li>
  <li>我们如何保护您的个人信息</li>
  <li>您的权利</li>
  <li>我们如何处理未成年人的个人信息</li>
  <li>本政策如何更新</li>
  <li>如何联系我们</li>
</ul>
<p><strong>请您在使用本平台服务前，仔细阅读并充分理解本隐私政策的全部内容。如果您不同意本隐私政策，请不要注册或使用本平台服务。</strong></p>

<h3>第一条 我们如何收集和使用您的个人信息</h3>
<p>我们会按照如下方式收集您在使用服务时主动提供或因使用服务而产生的信息，用以向您提供服务、优化我们的服务以及保障您的账户安全。</p>

<h4>1.1 账户注册与登录</h4>
<p>当您注册和登录时，我们需要收集以下信息：</p>
<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%;">
  <tr style="background-color: #f5f5f5;">
    <th>信息类型</th>
    <th>收集目的</th>
    <th>是否必须</th>
  </tr>
  <tr>
    <td>用户名</td>
    <td>创建账户、用户身份识别</td>
    <td>是</td>
  </tr>
  <tr>
    <td>电子邮箱</td>
    <td>账户注册验证、密码找回、重要通知</td>
    <td>是</td>
  </tr>
  <tr>
    <td>密码</td>
    <td>账户安全验证（加密存储）</td>
    <td>是</td>
  </tr>
  <tr>
    <td>真实姓名</td>
    <td>证书颁发、实名认证（如需要）</td>
    <td>否</td>
  </tr>
  <tr>
    <td>头像</td>
    <td>个人资料展示</td>
    <td>否</td>
  </tr>
</table>

<h4>1.2 学习服务</h4>
<p>当您使用本平台学习服务时，我们会收集：</p>
<ul>
  <li><strong>学习记录：</strong>答题记录、答题时间、正确率、错题记录等，用于提供学习统计和个性化推荐。</li>
  <li><strong>学习行为：</strong>科目选择、答题偏好、学习时长等，用于优化学习体验和AI评估分析。</li>
</ul>

<h4>1.3 支付服务</h4>
<p>当您购买积分或其他付费服务时，我们会收集：</p>
<ul>
  <li><strong>交易信息：</strong>订单号、购买金额、购买时间、支付状态。</li>
  <li><strong>支付信息：</strong>我们不直接收集您的银行卡号、支付密码等敏感支付信息，这些信息由第三方支付机构（如微信支付、支付宝）安全处理。</li>
</ul>

<h4>1.4 设备与日志信息</h4>
<p>为保障服务安全和优化体验，我们会自动收集：</p>
<ul>
  <li><strong>设备信息：</strong>设备型号、操作系统版本、浏览器类型、唯一设备标识符。</li>
  <li><strong>日志信息：</strong>IP地址、访问时间、访问页面、操作记录。</li>
</ul>
<p>这些信息用于安全防护、服务优化、故障排查等目的。</p>

<h4>1.5 客服与反馈</h4>
<p>当您联系客服或提交反馈时，我们会收集您提供的联系方式和问题描述，用于处理您的咨询和投诉。</p>

<h3>第二条 我们如何使用 Cookie 和同类技术</h3>
<p><strong>2.1 Cookie</strong></p>
<p>我们使用 Cookie 来记住您的登录状态、偏好设置，以便为您提供更便捷的服务。您可以通过浏览器设置拒绝或管理 Cookie，但这可能影响您使用本平台的某些功能。</p>
<p><strong>2.2 网站信标和像素标签</strong></p>
<p>我们可能使用网站信标、像素标签等技术，用于统计用户访问行为，改进我们的服务。</p>

<h3>第三条 我们如何共享、转让、公开披露您的个人信息</h3>
<p><strong>3.1 共享</strong></p>
<p>我们不会与任何第三方共享您的个人信息，但以下情况除外：</p>
<ul>
  <li><strong>获得您的明确同意后：</strong>经您同意后，我们可能与第三方共享您的信息。</li>
  <li><strong>法律法规要求：</strong>根据法律法规、法律程序、政府要求或司法裁定必须披露的情况。</li>
  <li><strong>服务提供商：</strong>为提供服务，我们可能委托第三方服务商处理您的信息（如云服务、支付服务），但他们仅能按照我们的指示处理，并受严格的保密约束。</li>
</ul>
<p><strong>3.2 转让</strong></p>
<p>除非获得您的明确同意，或因业务合并、收购、资产转让等原因，我们不会将您的信息转让给第三方。</p>
<p><strong>3.3 公开披露</strong></p>
<p>我们不会公开披露您的个人信息，除非获得您的明确同意或法律法规要求。</p>

<h3>第四条 我们如何保护您的个人信息</h3>
<p><strong>4.1 安全措施</strong></p>
<p>我们采取以下措施保护您的个人信息安全：</p>
<ul>
  <li><strong>数据加密：</strong>使用 HTTPS 协议传输数据，敏感信息（如密码）采用加密存储。</li>
  <li><strong>访问控制：</strong>严格限制员工访问用户数据的权限，仅授权必要人员在必要时访问。</li>
  <li><strong>安全审计：</strong>定期进行安全评估和漏洞扫描，及时修复安全问题。</li>
  <li><strong>数据备份：</strong>定期备份数据，防止数据丢失。</li>
</ul>
<p><strong>4.2 安全事件处理</strong></p>
<p>如发生个人信息安全事件，我们将按照法律法规要求，及时向您告知事件情况、可能的影响、已采取的措施等。</p>

<h3>第五条 您的权利</h3>
<p>根据《中华人民共和国个人信息保护法》等法律法规，您对您的个人信息享有以下权利：</p>
<p><strong>5.1 查阅权</strong></p>
<p>您有权查阅您的个人信息，可通过账户设置页面查看您的基本资料、学习记录等。</p>
<p><strong>5.2 更正权</strong></p>
<p>当您发现我们处理的个人信息有错误时，您有权要求我们更正。</p>
<p><strong>5.3 删除权</strong></p>
<p>在以下情况下，您可以要求我们删除您的个人信息：</p>
<ul>
  <li>处理目的已实现、无法实现或不再必要；</li>
  <li>我们停止提供服务或服务期限届满；</li>
  <li>您撤回同意；</li>
  <li>我们违反法律法规或协议处理个人信息。</li>
</ul>
<p><strong>5.4 撤回同意权</strong></p>
<p>您可以通过注销账户等方式撤回对我们收集和处理您个人信息的同意。</p>
<p><strong>5.5 注销账户</strong></p>
<p>您可以通过账户设置或联系客服申请注销账户。注销后，我们将停止为您提供服务，并根据法律法规要求删除或匿名化处理您的个人信息。</p>
<p><strong>5.6 获取副本</strong></p>
<p>您有权获取您的个人信息副本，可通过联系客服申请。</p>

<h3>第六条 我们如何处理未成年人的个人信息</h3>
<p><strong>6.1</strong> 本平台主要面向成年用户。如果您是未满18周岁的未成年人，请在监护人的指导下阅读本隐私政策，并在监护人同意后使用本平台服务。</p>
<p><strong>6.2</strong> 如果您是未满14周岁的儿童，请不要注册本平台账户或提供任何个人信息。</p>
<p><strong>6.3</strong> 如果我们发现在未获得监护人同意的情况下收集了未成年人的个人信息，我们将尽快删除相关信息。</p>

<h3>第七条 本政策如何更新</h3>
<p><strong>7.1</strong> 我们可能会根据法律法规变化、业务发展需要更新本隐私政策。</p>
<p><strong>7.2</strong> 对于重大变更，我们会在生效前通过平台公告、弹窗提示、邮件等方式通知您。</p>
<p><strong>7.3</strong> 如果您不同意更新后的政策，请停止使用本平台服务。继续使用即表示您同意更新后的政策。</p>

<h3>第八条 如何联系我们</h3>
<p>如果您对本隐私政策有任何疑问、意见或建议，或需要行使您的个人信息权利，请通过以下方式联系我们：</p>
<ul>
  <li><strong>邮箱：</strong>privacy@t2education.com</li>
  <li><strong>电话：</strong>400-XXX-XXXX（工作日 9:00-18:00）</li>
  <li><strong>地址：</strong>[公司注册地址]</li>
</ul>
<p>我们将在15个工作日内回复您的请求。</p>

<h3>第九条 适用法律与争议解决</h3>
<p><strong>9.1</strong> 本隐私政策的订立、效力、解释及争议解决均适用中华人民共和国法律。</p>
<p><strong>9.2</strong> 如发生争议，双方应友好协商解决；协商不成的，任何一方可向本平台所在地有管辖权的人民法院提起诉讼。</p>

<hr/>
<p><em>感谢您信任并使用 T2 Education！我们将持续努力保护您的个人信息安全。</em></p>
`;

// 付费服务协议内容
const paymentServiceContent = `
<h2>T2 Education 付费服务协议</h2>
<p><strong>版本号：</strong>1.0.0</p>
<p><strong>生效日期：</strong>2024年1月1日</p>
<p><strong>更新日期：</strong>2024年1月1日</p>

<hr/>

<h3>特别提示</h3>
<p style="background-color: #fff3cd; padding: 15px; border-radius: 8px; border-left: 4px solid #ffc107;">
<strong>重要声明：</strong>在您购买本平台任何付费服务之前，请您务必仔细阅读本协议全部内容。<strong>本平台提供的积分、会员等均为虚拟商品/服务，一经购买成功，除法律法规规定的情形外，不支持退款。</strong>点击"同意并支付"即表示您已充分理解并同意本协议。
</p>

<h3>第一条 服务说明</h3>
<p><strong>1.1 积分服务</strong></p>
<p>积分是本平台的虚拟权益凭证，用户可通过购买获得积分，用于解锁和使用平台的付费功能。</p>
<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%;">
  <tr style="background-color: #f5f5f5;">
    <th>功能</th>
    <th>积分消耗</th>
    <th>说明</th>
  </tr>
  <tr>
    <td>答题练习</td>
    <td>1积分/题</td>
    <td>每完成一道题目消耗1积分</td>
  </tr>
  <tr>
    <td>AI智能评估</td>
    <td>10积分/次</td>
    <td>每次生成AI学习评估报告消耗10积分</td>
  </tr>
  <tr>
    <td>错题回顾</td>
    <td>免费</td>
    <td>回顾已有错题不消耗积分</td>
  </tr>
</table>
<p><strong>1.2 积分套餐</strong></p>
<p>本平台提供多种积分套餐供您选择，具体套餐内容、价格以购买页面展示为准。</p>
<p><strong>1.3 积分有效期</strong></p>
<p>购买的积分自购买之日起<strong>永久有效</strong>，不设有效期限制。但若您的账户被封禁或注销，剩余积分将无法使用。</p>

<h3>第二条 购买与支付</h3>
<p><strong>2.1 购买流程</strong></p>
<ol>
  <li>登录您的 T2 Education 账户；</li>
  <li>选择需要购买的积分套餐；</li>
  <li>阅读并同意本《付费服务协议》；</li>
  <li>选择支付方式并完成支付；</li>
  <li>支付成功后，积分将即时到账。</li>
</ol>
<p><strong>2.2 支付方式</strong></p>
<p>本平台支持以下支付方式：</p>
<ul>
  <li>微信支付</li>
  <li>支付宝</li>
  <li>银联支付</li>
  <li>其他本平台接入的支付渠道</li>
</ul>
<p><strong>2.3 支付安全</strong></p>
<p>所有支付操作均通过具有合法资质的第三方支付机构完成，本平台不直接获取您的银行卡号、支付密码等敏感信息。请您在支付时注意保护个人信息安全。</p>
<p><strong>2.4 订单查询</strong></p>
<p>您可以在账户中心的"订单记录"中查看所有购买记录，包括订单号、购买时间、支付金额、积分数量等信息。</p>

<h3>第三条 退款政策</h3>
<p style="background-color: #f8d7da; padding: 15px; border-radius: 8px; border-left: 4px solid #dc3545;">
<strong>⚠️ 重要提示：</strong>根据《中华人民共和国消费者权益保护法》第二十五条规定，在线提供的数字化商品不适用七日无理由退货。本平台提供的积分属于虚拟商品，<strong>一经购买成功，除以下情形外，不支持退款</strong>。
</p>
<p><strong>3.1 可退款情形</strong></p>
<p>仅在以下情况下，您可以申请退款：</p>
<ul>
  <li><strong>重复购买：</strong>因技术故障导致同一订单重复扣款，多扣部分可申请退款。</li>
  <li><strong>支付异常：</strong>支付成功但积分未到账，经核实确认后可申请退款或补发积分。</li>
  <li><strong>平台原因：</strong>因本平台原因导致您无法正常使用已购买的服务，可按实际情况协商退款。</li>
</ul>
<p><strong>3.2 不予退款情形</strong></p>
<ul>
  <li>积分已部分或全部使用；</li>
  <li>用户自身原因导致无法使用（如账户被封禁、忘记密码等）；</li>
  <li>购买时间超过7天且积分未使用；</li>
  <li>通过非本平台官方渠道购买；</li>
  <li>使用优惠券、促销活动购买的订单（以具体活动规则为准）；</li>
  <li>用户违反《用户服务协议》相关规定。</li>
</ul>
<p><strong>3.3 退款申请</strong></p>
<ol>
  <li>如符合退款条件，请在购买后<strong>7个工作日内</strong>联系客服申请；</li>
  <li>提供订单号、支付凭证、退款原因等信息；</li>
  <li>客服将在收到申请后<strong>3个工作日内</strong>完成审核；</li>
  <li>审核通过后，退款将在<strong>5-10个工作日内</strong>原路退回您的支付账户。</li>
</ol>

<h3>第四条 积分使用规则</h3>
<p><strong>4.1 积分性质</strong></p>
<ul>
  <li>积分仅可在本平台内使用，不可兑换现金；</li>
  <li>积分不可转让、赠送给其他用户；</li>
  <li>积分不可跨账户使用。</li>
</ul>
<p><strong>4.2 积分消费</strong></p>
<ul>
  <li>每次使用付费功能前，系统将提示所需积分数量；</li>
  <li>确认后将自动扣除相应积分，扣除后不可撤销；</li>
  <li>积分余额不足时，需先充值后方可使用付费功能。</li>
</ul>
<p><strong>4.3 积分查询</strong></p>
<p>您可以在账户中心查看当前积分余额和积分消费明细。</p>

<h3>第五条 优惠活动</h3>
<p><strong>5.1 促销活动</strong></p>
<p>本平台可能不定期推出积分优惠活动，具体规则以活动页面公告为准。</p>
<p><strong>5.2 优惠券</strong></p>
<ul>
  <li>优惠券需在有效期内使用，过期作废；</li>
  <li>优惠券不可兑换现金，不可与其他优惠叠加使用（另有说明除外）；</li>
  <li>使用优惠券购买的订单发生退款时，优惠券不予退还。</li>
</ul>

<h3>第六条 发票开具</h3>
<p><strong>6.1</strong> 您可以在完成支付后申请开具电子发票。</p>
<p><strong>6.2</strong> 发票内容为"技术服务费"或"信息服务费"。</p>
<p><strong>6.3</strong> 请在订单完成后<strong>30日内</strong>申请开票，逾期可能无法开具。</p>
<p><strong>6.4</strong> 已开具发票的订单申请退款时，需先退回发票。</p>

<h3>第七条 知识产权</h3>
<p><strong>7.1</strong> 购买积分后，您获得使用本平台付费服务的权利，但不获得任何内容的知识产权。</p>
<p><strong>7.2</strong> 您不得将通过付费服务获取的题目、解析、评估报告等内容用于商业目的或分享给第三方。</p>

<h3>第八条 责任限制</h3>
<p><strong>8.1</strong> 本平台尽力确保服务的稳定性和可用性，但不对以下情况承担责任：</p>
<ul>
  <li>因不可抗力导致的服务中断；</li>
  <li>因第三方支付机构原因导致的支付失败或延迟；</li>
  <li>因用户自身原因导致的损失（如密码泄露、操作失误等）。</li>
</ul>
<p><strong>8.2</strong> 在法律允许的最大范围内，本平台对因使用付费服务产生的任何间接、偶然、特殊或后果性损失不承担责任。</p>

<h3>第九条 协议变更</h3>
<p><strong>9.1</strong> 本平台有权根据法律法规变化及业务需要修订本协议。</p>
<p><strong>9.2</strong> 重大变更将提前<strong>7日</strong>通过平台公告、站内消息等方式通知用户。</p>
<p><strong>9.3</strong> 如您不同意变更后的协议，请停止购买付费服务；继续购买即表示同意变更后的协议。</p>

<h3>第十条 法律适用与争议解决</h3>
<p><strong>10.1</strong> 本协议适用中华人民共和国法律。</p>
<p><strong>10.2</strong> 如发生争议，双方应友好协商解决；协商不成的，任何一方可向本平台所在地有管辖权的人民法院提起诉讼。</p>

<h3>第十一条 联系我们</h3>
<p>如您对本协议或付费服务有任何疑问，请通过以下方式联系我们：</p>
<ul>
  <li><strong>客服邮箱：</strong>payment@t2education.com</li>
  <li><strong>客服电话：</strong>400-XXX-XXXX（工作日 9:00-18:00）</li>
  <li><strong>在线客服：</strong>平台内"帮助与反馈"功能</li>
</ul>

<hr/>
<p style="text-align: center; color: #666;">
<em>感谢您选择 T2 Education！祝您学习顺利，考试成功！</em>
</p>
`;

async function update() {
  console.log('🔄 开始更新协议内容...');

  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_DATABASE || 't2_education',
  });

  try {
    await dataSource.initialize();
    console.log('✅ 数据库连接成功');

    // 更新用户服务协议（更新最新的活动版本）
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const userServiceResult = await dataSource.query(
      `
      UPDATE agreements
      SET content = $1, published_at = NOW()
      WHERE code = 'user_service' AND is_active = true
    `,
      [userServiceContent.trim()],
    );
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    console.log(`✅ 用户服务协议更新完成，影响 ${userServiceResult[1]} 行`);

    // 更新隐私政策
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const privacyResult = await dataSource.query(
      `
      UPDATE agreements
      SET content = $1, published_at = NOW()
      WHERE code = 'privacy_policy' AND is_active = true
    `,
      [privacyPolicyContent.trim()],
    );
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    console.log(`✅ 隐私政策更新完成，影响 ${privacyResult[1]} 行`);

    // 更新付费服务协议
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const paymentResult = await dataSource.query(
      `
      UPDATE agreements
      SET content = $1, published_at = NOW()
      WHERE code = 'payment_service' AND is_active = true
    `,
      [paymentServiceContent.trim()],
    );
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    console.log(`✅ 付费服务协议更新完成，影响 ${paymentResult[1]} 行`);

    // 再次检查更新结果
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const result = await dataSource.query(`
      SELECT code, title, version, LENGTH(content) as content_length, is_active
      FROM agreements
      WHERE is_active = true
      ORDER BY code
    `);

    console.log('\n📋 更新后的协议数据：');
    console.table(result);

    console.log('\n🎉 协议内容更新完成！');
  } catch (error) {
    console.error('❌ 更新失败:', error);
    throw error;
  } finally {
    await dataSource.destroy();
  }
}

update().catch((error) => {
  console.error(error);
  process.exit(1);
});
