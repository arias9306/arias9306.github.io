import { createSignal } from 'solid-js';
import { dealLabel } from '../utils/dealLabel.ts';
import { formatDate } from '../utils/formatDate.ts';
import { splitByMatch } from '../utils/splitByMatch.ts';
import { t } from '../i18n/utils.ts';

export function Search(props) {
  const [inputVal, setInputVal] = createSignal('');

  const resultPosts = () => {
    const query = inputVal().toLowerCase();
    if (!query) return [];
    return props.posts.filter(({ data }) =>
      [data.title, data.description].some((text) => text?.toLowerCase().includes(query)),
    );
  };

  const highlight = (text) =>
    splitByMatch(text ?? '', inputVal()).map((part, index) =>
      index % 2 ? <span class="text-skin-active font-bold">{part}</span> : part,
    );

  return (
    <div>
      <label class="relative block">
        <span class="absolute inset-y-0 flex items-center pl-2 opacity-75">
          <i class="ri-search-line text-skin-active ml-1"></i>
        </span>
        <input
          id="search-input"
          class="block w-full rounded border border-opacity-40 bg-skin-fill text-skin-base py-3 pl-10 pr-3 placeholder:italic placeholder:text-opacity-75 focus:border-skin-accent focus:outline-none"
          placeholder={t('search.placeholder')}
          type="text"
          name="search"
          value={inputVal()}
          onInput={(e) => setInputVal(e.target.value)}
          autofocus
        />
      </label>

      {resultPosts().length > 0 && (
        <div class="my-2">
          {t('search.searchLabelOne')}
          <span class="px-2 font-bold text-skin-active">{resultPosts().length}</span>
          {t('search.searchLabelTwo')}
        </div>
      )}

      <div class="my-4">
        {resultPosts().map((post) => (
          <>
            <a
              class="text-xl underline-offset-4 decoration-skin-base decoration-wavy hover:underline hover:decoration-sky-500 font-bold"
              href={'/' + post.collection + '/' + post.id}
            >
              {highlight(post.data.title)}
            </a>
            <div class="flex items-center">
              {post.data.date ? (
                <div class="flex items-center cursor-pointer">
                  <i class="ri-calendar-2-fill mr-1" />
                  <div class="tag">{formatDate(post.data.date)}</div>
                </div>
              ) : (
                ''
              )}

              {dealLabel(post.data.category)
                .filter((item) => item !== 'uncategorized')
                .map((categoryName, categoryNameIndex) => (
                  <div class="flex  items-center  cursor-pointer">
                    <div class="divider-vertical" />
                    <i class="ri-folder-2-fill mr-1" />
                    <a href={'/category/' + categoryName}>{categoryName}</a>
                  </div>
                ))}

              {dealLabel(post.data.tags).map((tagName, tagIndex) => (
                <div class="flex  items-center  cursor-pointer">
                  <div class="divider-vertical" />
                  <i class="ri-price-tag-3-fill mr-1" />
                  <a href={'/tags/' + tagName}>{tagName}</a>
                </div>
              ))}
            </div>
            <p class="break-all mb-4">{highlight(post.data.description)}</p>
          </>
        ))}
      </div>
    </div>
  );
}
