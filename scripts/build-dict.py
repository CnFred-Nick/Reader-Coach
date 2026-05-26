#!/usr/bin/env python3
# scripts/build-dict.py
# 用法: python build-dict.py ecdict.csv ./dict/
# 依赖: Python 3.8+，无第三方库
# 输出: dict/cet4.json  dict/cet6.json  dict/kaoyan.json  dict/ielts.json  dict/gre.json

import csv, json, sys, os, re

TIERS = ['cet4', 'cet6', 'kaoyan', 'ielts', 'gre']

# ECDICT tag 字段 → 我们的 tier
TAG_MAP = {
    'zk':    'cet4',    # 中考，作为 cet4 兜底
    'gk':    'cet4',    # 高考
    'cet4':  'cet4',
    'cet6':  'cet6',
    'ky':    'kaoyan',  # 考研
    'ielts': 'ielts',
    'toefl': 'ielts',   # 托福并入雅思档
    'gre':   'gre',
}

TIER_PRIORITY = {t: i for i, t in enumerate(TIERS)}  # cet4=0 最高优先

# 常见词性缩写标准化
POS_MAP = {
    'noun':      'n.',   'verb':      'v.',
    'adjective': 'adj.', 'adverb':    'adv.',
    'pronoun':   'pron.','preposition':'prep.',
    'conjunction':'conj.','interjection':'int.',
    'n':  'n.',  'v':  'v.',
    'adj':'adj.','adv':'adv.',
    'vt': 'v.',  'vi': 'v.',
}

def clean_pos(raw):
    if not raw:
        return 'n.'
    first = re.split(r'[/,;\s]', raw.strip())[0].lower()
    return POS_MAP.get(first, first[:6] + '.' if first else 'n.')

def clean_gloss(raw):
    """从 ECDICT translation 字段提取第一条中文释义。"""
    if not raw:
        return ''
    # ECDICT 用 \n 分隔多条释义
    lines = re.split(r'\\n|\n', raw)
    for line in lines:
        line = re.sub(r'^\s*[\d]+[.、)）]\s*', '', line).strip()
        # 必须含汉字
        if re.search(r'[一-鿿]', line):
            # 去掉末尾括号里的英文注释
            line = re.sub(r'\s*[（(][^）)]*[）)]\s*$', '', line).strip()
            return line[:28]   # 最多 28 字符
    return ''

def main(csv_path, out_dir):
    if not os.path.isfile(csv_path):
        print(f'错误：找不到文件 {csv_path}')
        sys.exit(1)

    os.makedirs(out_dir, exist_ok=True)
    result = {t: {} for t in TIERS}
    skipped = 0
    total   = 0

    with open(csv_path, encoding='utf-8', errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            total += 1
            word = row.get('word', '').strip().lower()

            # 只收录纯英文单词（字母 + 连字符/撇号）
            if not word or not re.fullmatch(r"[a-z][a-z'\-]*", word):
                skipped += 1
                continue

            tags  = row.get('tag', '').lower().split()
            gloss = clean_gloss(row.get('translation', ''))
            pos   = clean_pos(row.get('pos', ''))

            if not gloss:
                skipped += 1
                continue

            # 找到该词优先级最高（最低档）的 tier
            best_tier = None
            best_pri  = 999
            for tag in tags:
                tier = TAG_MAP.get(tag)
                if tier and TIER_PRIORITY[tier] < best_pri:
                    best_tier = tier
                    best_pri  = TIER_PRIORITY[tier]

            if best_tier is None:
                skipped += 1
                continue

            # 同一词只取第一次遇到的（优先级已在 TAG_MAP 里控制）
            if word not in result[best_tier]:
                result[best_tier][word] = {'pos': pos, 'gloss': gloss}

    print(f'\n处理完成：共 {total} 行，跳过 {skipped} 行\n')

    grand = 0
    for tier in TIERS:
        count = len(result[tier])
        grand += count
        path  = os.path.join(out_dir, f'{tier}.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(result[tier], f, ensure_ascii=False, separators=(',', ':'))
        print(f'  {tier:8s}  {count:6,} 词  →  {path}')

    print(f'\n  合计     {grand:6,} 词')

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('用法: python build-dict.py <ecdict.csv> [输出目录]')
        print('示例: python build-dict.py ecdict.csv ./dict/')
        sys.exit(0)
    csv_path = sys.argv[1]
    out_dir  = sys.argv[2] if len(sys.argv) > 2 else './dict'
    main(csv_path, out_dir)
