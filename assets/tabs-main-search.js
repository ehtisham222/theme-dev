
// Clean tab functionality that doesn't interfere with facets
document.addEventListener('DOMContentLoaded', function() {
  const tabs = document.querySelectorAll('.search-tab');
  const contents = document.querySelectorAll('.search-tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', function(e) {
      e.preventDefault();
      
      const targetTab = this.getAttribute('data-tab');
      
      // Remove active class from all tabs and contents
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));
      
      // Add active class to clicked tab
      this.classList.add('active');
      
      // Show corresponding content
      const targetContent = document.getElementById(targetTab + '-content');
      if (targetContent) {
        targetContent.classList.add('active');
      }
      
      // Show/hide facets and active filters only for products tab
      const facetsWrapper = document.querySelector('.facets-wrapper');
      const facetsForm = document.querySelector('.facets-vertical-sort');
      const activeFilters = document.querySelector('.active-filters-above-grid');
      
      if (targetTab === 'products') {
        if (facetsWrapper) facetsWrapper.style.display = 'block';
        if (facetsForm) facetsForm.style.display = 'block';
        if (activeFilters) activeFilters.style.display = 'block';
      } else {
        if (facetsWrapper) facetsWrapper.style.display = 'none';
        if (facetsForm) facetsForm.style.display = 'none';
        if (activeFilters) activeFilters.style.display = 'none';
      }
    });
  });
});
