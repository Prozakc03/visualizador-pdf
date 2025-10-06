import * as pdfjsLib from 'https://unpkg.com/pdfjs-dist@latest/build/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://unpkg.com/pdfjs-dist@latest/build/pdf.worker.min.mjs';

let fileSelector = document.querySelector('.fileSelector');
fileSelector.addEventListener('change', function (event) {
  const file = event.target.files[0];
  if (file) {
    const fileReader = new FileReader();
    fileReader.onload = function (event) {
      const pdfURL = event.target.result;
      initPDFViewer(pdfURL);
    };
    fileReader.readAsDataURL(file);
  }
});

(function () {
  let currentPageIndex = 0;
  let pageMode = 1;
  let cursorIndex = Math.floor(currentPageIndex / pageMode);
  let pdfInstance = null;
  let totalPagesCount = 0;

  const viewport = document.querySelector('#viewport');

  window.initPDFViewer = function (pdfURL) {
    pdfjsLib.getDocument(pdfURL).promise.then((pdf) => {
      pdfInstance = pdf;
      totalPagesCount = pdf.numPages;
      initPager();
      initPageMode();
      render();
    });
  };

  function onPagerButtonsClick(event) {
    const action = event.target.getAttribute('data-pager');
    if (action === 'prev') {
      if (currentPageIndex === 0) {
        return;
      }
      currentPageIndex -= pageMode;
      if (currentPageIndex < 0) {
        currentPageIndex = 0;
      }
      render();
    }
    if (action === 'next') {
      if (currentPageIndex === totalPagesCount - 1) {
        return;
      }
      currentPageIndex += pageMode;
      if (currentPageIndex > totalPagesCount - 1) {
        currentPageIndex = totalPagesCount - 1;
      }
      render();
    }
  }

  function initPager() {
    const pager = document.querySelector('#pager');
    pager.addEventListener('click', onPagerButtonsClick);
  }

  function onPageModeChange(event) {
    pageMode = Number(event.target.value);
    render();
  }

  function initPageMode() {
    const input = document.querySelector('#page-mode input');
    input.setAttribute('max', totalPagesCount);
    input.addEventListener('change', onPageModeChange);
  }

  function render() {
    cursorIndex = Math.floor(currentPageIndex / pageMode);
    const startPageIndex = cursorIndex * pageMode;
    const endPageIndex =
      startPageIndex + pageMode < totalPagesCount
        ? startPageIndex + pageMode - 1
        : totalPagesCount - 1;

    const renderPagesPromises = [];
    for (let i = startPageIndex; i <= endPageIndex; i++) {
      renderPagesPromises.push(pdfInstance.getPage(i + 1));
    }

    Promise.all(renderPagesPromises).then((pages) => {
      const pagesHTML = pages
        .map(
          () =>
            `<div style="width: ${
              pageMode > 1 ? '50%' : '100%'
            }"><canvas></canvas></div>`,
        )
        .join('');
      viewport.innerHTML = pagesHTML;
      pages.forEach((page, index) => renderPage(page, index));
    });
  }

  function renderPage(page, pageIndex) {
    let pdfViewport = page.getViewport({ scale: 1 });

    const container = viewport.children[pageIndex];
    if (!container) {
      console.error('Container not found for page ' + pageIndex);
      return;
    }

    const canvas = container.querySelector('canvas');
    const context = canvas.getContext('2d');

    pdfViewport = page.getViewport({
      scale: container.offsetWidth / pdfViewport.width,
    });

    canvas.height = pdfViewport.height;
    canvas.width = pdfViewport.width;

    page.render({
      canvasContext: context,
      viewport: pdfViewport,
    });
  }
})();

initPDFViewer('assets/sample-local-pdf.pdf');