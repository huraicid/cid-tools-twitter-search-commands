<template>
  <div class="app">
    <header class="app-head">
      <h1>Twitter Search Commands Tool</h1>
      <p>条件を入力すると、Twitter の検索欄に貼り付けて使える検索コマンドを作ります。</p>
    </header>

    <div class="layout">
      <section aria-labelledby="conditions-title">
        <h2 id="conditions-title" class="section-title">Conditions</h2>

        <!-- Twitter Account ID Input Field -->
        <div id="account-id" class="field">
          <label for="accountId">Twitter Account ID (Numeric)</label>
          <input
            type="text"
            id="accountId"
            v-model="accountId"
            @input="handleInput(accountId)"
            class="control"
            placeholder="e.g., 44196397 for @elonmusk"
            autocomplete="off"
            spellcheck="false"
            autocapitalize="off"
            name="accountId"
            data-form="search-params"
            data-type="social-id"
          />
        </div>

        <!-- Keywords Input Field -->
        <div id="keywords-group" class="field">
          <label for="keywords">Keywords</label>
          <input
            type="text"
            id="keywords"
            v-model="keywords"
            @input="handleInput(keywords)"
            class="control"
            placeholder="e.g., AI, technology"
            autocomplete="off"
            spellcheck="false"
            autocapitalize="off"
            name="keywords"
            data-form="search-params"
            data-type="search-terms"
          />
          <label class="check">
            <input type="checkbox" v-model="keywordMode" true-value="words" false-value="phrase" />
            <span>空白で区切った語を、それぞれ含む投稿を探す（オフ: 全体を 1 つのフレーズとして探す）</span>
          </label>
        </div>

        <!-- Date Input Field -->
        <fieldset id="date-from" class="field">
          <legend>Date</legend>
          <div class="range">
            <input type="date" id="date" v-model="dateFrom" @input="handleInput(dateFrom)" class="control" aria-label="Date (from)" autocomplete="off" spellcheck="false" autocapitalize="off" name="dateFrom" />
            <span class="range-sep" aria-hidden="true">～</span>
            <input type="date" id="dateTo" v-model="dateTo" @input="handleInput(dateTo)" class="control" aria-label="Date (to)" autocomplete="off" spellcheck="false" autocapitalize="off" name="dateTo" />
          </div>
        </fieldset>

        <fieldset id="favorites" class="field">
          <legend>Favorites</legend>
          <div class="range">
            <input type="number" id="favorite-min" v-model="favoriteMin" @input="handleInput(favoriteMin)" class="control" placeholder="default: 0" aria-label="Favorites (min)" autocomplete="off" spellcheck="false" autocapitalize="off" name="favoriteMin" />
            <span class="range-sep" aria-hidden="true">～</span>
            <input type="number" id="favorite-max" v-model="favoriteMax" @input="handleInput(favoriteMax)" class="control" placeholder="default: +inf" aria-label="Favorites (max)" autocomplete="off" spellcheck="false" autocapitalize="off" name="favoriteMax" />
          </div>
        </fieldset>

        <fieldset id="retweets" class="field">
          <legend>Retweets</legend>
          <div class="range">
            <input type="number" id="retweet-min" v-model="retweetMin" @input="handleInput(retweetMin)" class="control" placeholder="default: 0" aria-label="Retweets (min)" autocomplete="off" spellcheck="false" autocapitalize="off" name="retweetMin" />
            <span class="range-sep" aria-hidden="true">～</span>
            <input type="number" id="retweet-max" v-model="retweetMax" @input="handleInput(retweetMax)" class="control" placeholder="default: +inf" aria-label="Retweets (max)" autocomplete="off" spellcheck="false" autocapitalize="off" name="retweetMax" />
          </div>
        </fieldset>

        <fieldset id="replies" class="field">
          <legend>Replies</legend>
          <div class="range">
            <input type="number" id="reply-min" v-model="replyMin" @input="handleInput(replyMin)" class="control" placeholder="default: 0" aria-label="Replies (min)" autocomplete="off" spellcheck="false" autocapitalize="off" name="replyMin" />
            <span class="range-sep" aria-hidden="true">～</span>
            <input type="number" id="reply-max" v-model="replyMax" @input="handleInput(replyMax)" class="control" placeholder="default: +inf" aria-label="Replies (max)" autocomplete="off" spellcheck="false" autocapitalize="off" name="replyMax" />
          </div>
        </fieldset>

        <ul v-if="errors.length" role="alert" class="errors">
          <li v-for="e in errors" :key="e">{{ e }}</li>
        </ul>

        <button id="generateBtn" type="button" @click="generateCommand()" class="btn">
          Generate Search Command
        </button>
      </section>

      <section class="result-col" aria-labelledby="result-title">
        <h2 id="result-title" class="section-title">Search Command Result</h2>
        <div class="slab">
          <textarea id="result" :value="result" @input="result = $event.target.value"
            placeholder="条件を入力して「Generate Search Command」を押すと、ここに検索コマンドが出ます。"
            autocomplete="off" spellcheck="false" autocapitalize="off" name="result" readonly role="textbox" aria-label="Generated search command"></textarea>
        </div>
        <div class="copy-row">
          <button id="copyBtn" type="button" class="btn btn-sub" :disabled="!result" @click="copyCommand()">
            {{ copyState === 'done' ? 'Copied' : 'Copy command' }}
          </button>
          <p class="copy-status" role="status">{{ copyState === 'failed' ? 'コピーできませんでした。コマンドを選択して、手動でコピーしてください。' : '' }}</p>
        </div>
        <p class="note">
          生成したコマンドをコピーして、Twitter の検索欄に貼り付けると結果を確認できます。
        </p>
      </section>
    </div>
  </div>
  <footer class="app-foot">
    <p>(C) 2026 huraicid. All rights reserved.</p>
  </footer>
</template>

<script>
import { ref, nextTick, onMounted } from 'vue';
import '../assets/css/main.css';
import { buildSearchCommand } from '../utils/search-command';

export default {
  setup() {
    // reactive form state
    const accountId = ref('');
    const keywords = ref('');
    const keywordMode = ref('phrase');
    const dateFrom = ref('');
    const dateTo = ref('');
    const favoriteMin = ref('');
    const favoriteMax = ref('');
    const retweetMin = ref('');
    const retweetMax = ref('');
    const replyMin = ref('');
    const replyMax = ref('');
    const result = ref('');
    const errors = ref([]);
    const copyState = ref('idle');

    // ブラウザ拡張機能との競合を避けるために、DOM更新後に少し待つ
    const updateValue = (refObj, value) => {
      try {
        if (refObj && refObj.value !== undefined) {
          refObj.value = value;
        }
      } catch (error) {
        console.warn('Error updating value:', error);
      }
    };

    // より安全なイベントハンドラー
    const handleInput = (refObj) => {
      return (event) => {
        try {
          if (event && event.target) {
            updateValue(refObj, event.target.value);
          }
        } catch (error) {
          console.warn('Error handling input:', error);
        }
      };
    };

    const generateCommand = () => {
      const { command, errors: errs } = buildSearchCommand({
        accountId: accountId.value,
        keywords: keywords.value,
        keywordMode: keywordMode.value,
        dateFrom: dateFrom.value,
        dateTo: dateTo.value,
        favoriteMin: favoriteMin.value,
        favoriteMax: favoriteMax.value,
        retweetMin: retweetMin.value,
        retweetMax: retweetMax.value,
        replyMin: replyMin.value,
        replyMax: replyMax.value,
      });
      errors.value = errs;
      updateValue(result, command);
      copyState.value = 'idle';
    };

    // 結果をクリップボードへコピーする（失敗したときは、手動でコピーできるよう選択する）
    const copyCommand = async () => {
      if (!result.value) return;
      try {
        await navigator.clipboard.writeText(result.value);
        copyState.value = 'done';
      } catch (error) {
        copyState.value = 'failed';
        document.getElementById('result')?.select();
      }
    };

    // コンポーネントマウント後にフォームを安定化
    onMounted(() => {
      nextTick(() => {
        // ブラウザ拡張機能がDOMを認識する時間を確保
        console.log('Form initialized');
      });
    });

    return {
      accountId,
      keywords,
      keywordMode,
      errors,
      copyState,
      copyCommand,
      dateFrom,
      dateTo,
      favoriteMin,
      favoriteMax,
      retweetMin,
      retweetMax,
      replyMin,
      replyMax,
      result,
      generateCommand,
      updateValue,
      handleInput,
    };
  },
};
</script>