import { YearLinks } from "./YearLinks";
import { Icon } from "./Icon";
import { servicePages } from "./service";

export function Guide({ close }: { close?: () => void }) {
  return (
    <div class="guide panel">
      <h1>择日规则说明</h1>
      <p>
        先在黄历里找出宜嫁娶的日期，再按新人生肖、女方行嫁月、家庭安排和场地档期缩小范围。所有日期按北京时间核对，民俗规则可按家人习惯调整。
      </p>
      <h2>婚期匹配分怎么算？</h2>
      <p>
        必须条件不符合的日期归入已排除。必须条件缺少资料时，日期归入待核对。其余日期按已核对的偏好组等权计算百分制匹配分，四舍五入到整数。同分按日期先后显示。只有必须条件、且全部通过时记
        100
        分。没有可评分依据时不指定首选。分数仅反映条件匹配程度，无法预测婚姻幸福。
      </p>
      <h2 id="example">为什么 2027 年 4 月 17 日能得 94 分？</h2>
      <p>
        以新娘公历 1995 年 5 月 12 日、新郎公历 1995 年 3 月 8
        日出生为例。按默认设置，这天宜嫁娶，冲猴，两人都属猪，两项必须条件均通过。
      </p>
      <p>
        这天是周六，农历三月十一。女方行嫁月和实际安排两组各得 100
        分。传统择日六项中仅「优先不将日」未满足，该组得
        5/6。三组等权平均，四舍五入得 94 分。更换生日或档期后，结果也会改变。
      </p>
      <h2 id="months">如何按女方生肖查大利月和小利月？</h2>
      <p>
        公农历、生肖、宜忌、吉神和节气采用{" "}
        <a href="https://github.com/6tail/lunar-typescript">lunar-typescript</a>
        1.8.6。生肖按农历新年换年。表中月份均为农历，闰月按同名月份核对。作为偏好时，大利月计满分，小利月计一半。
      </p>
      <table aria-label="女方生肖与农历行嫁月对照表">
        <thead>
          <tr>
            <th scope="col">女方生肖</th>
            <th scope="col">大利月</th>
            <th scope="col">小利月</th>
          </tr>
        </thead>
        <tbody>
          {[
            ["鸡、兔", "一、七", "六、十二"],
            ["虎、猴", "二、八", "三、九"],
            ["蛇、猪", "三、九", "二、八"],
            ["龙、狗", "四、十", "五、十一"],
            ["牛、羊", "五、十一", "四、十"],
            ["鼠、马", "六、十二", "一、七"],
          ].map((r) => (
            <tr>
              <th scope="row">{r[0]}</th>
              <td>{r[1]}</td>
              <td>{r[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>传统择日</h2>
      <p>
        三娘煞按农历初三、初七、十三、十八、廿二、廿七。杨公忌采用常见十三日表，闰月不重复套用。四离按二分二至前一日，四绝按四立前一日。不将日取当日吉神中的“不将”，建除偏好成、开、定、满。
      </p>
      <h2>父母生日没填，会影响结果吗？</h2>
      <p>
        默认不核对父母生日。设为「必须满足」后，勾选的家人生日缺失时，未被其他条件排除的日期会显示「待核对」。设为「尽量满足」时，缺资料的偏好不计分。已知生日与婚期相同仍会标出冲突。
      </p>
      <h2>如何只看酒店有空的日期？</h2>
      <p>
        在「规则与家庭安排」的「实际安排」里添加酒店可用档期，并设为「必须满足」。在日历中点选多个日期，或切换到「连续区间」选择起止日期。所有条件都在当前浏览器内计算。
      </p>
      <h2>周末宜嫁娶日期表</h2>
      <YearLinks newTab={!!close} />
      <nav class="guide-links" aria-label="服务信息">
        {Object.entries(servicePages).map(([path, label]) => (
          <a key={path} href={`/${path}/`} target="_blank" rel="noopener">
            {label}
          </a>
        ))}
      </nav>
      {close ? (
        <button class="primary" onClick={close}>
          返回婚期计算 <Icon name="arrow" size={16} />
        </button>
      ) : (
        <a class="primary" href="/">
          返回婚期计算 <Icon name="arrow" size={16} />
        </a>
      )}
    </div>
  );
}
