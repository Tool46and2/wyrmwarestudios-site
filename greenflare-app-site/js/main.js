"use strict";
/*
    Project: GreenFlare Escape From Tarkov Companion App Landing Page
    File: main.js
    Author: Jonathan Alvarez
    Date: December 2026
    Description: scripting for GreenFlare site: tabs, carousel, themes, beta signup and FAQ accordion.
*/

$(function (){
    //turns features tab list into jquery UI tabs
    $("#feature-tabs").tabs();

    //turns screens list into a slick carousel
    $(".screen-carousel").slick({
        slidesToShow: 3,
        centerMode: true,
        centerPadding: "0px",
        dots: true,
        arrows: true,
        infinite: true,
        speed: 400
    });

    //themes: load theme cards from local JSON file with AJAX
    const themesPerPage = 3;
    let allThemes = [];
    let shownCount = 0;

    //builds theme card
    function addThemeCard(theme){
        const $card = $("<article>", {"class": "theme-card"});

        $("<img>", {
            src: theme.image,
            alt: theme.alt
        }).attr({width: 400, height:220 }).appendTo($card);

        const $body = $("<div>", {"class": "theme-card-body"}).appendTo($card);
        $("<h3>").text(theme.name).appendTo($body);
        $("<span>", {"class": "theme-tag"}).text(theme.style).appendTo($body);
        $("<p>").text(theme.description).appendTo($body);

        $("#theme-list").append($card);
    }

    //shows more themes and updates count of themes shown out of 10
    function showMoreThemes(){
        const nextBatch = allThemes.slice(shownCount, shownCount + themesPerPage);

        nextBatch.forEach(addThemeCard);
        shownCount += nextBatch.length;

        $("#theme-count").text("Showing " + shownCount + " of " + allThemes.length);

        if (shownCount >= allThemes.length){
            $("#load-more").prop("hidden", true);
        }
    }

    //request themes.json
    $.getJSON("data/themes.json")
        .done(function (data){
            allThemes = data.themes;
            showMoreThemes();
        })
        .fail(function(){
            $("#theme-error").prop("hidden", false);
            $("#load-more").prop("hidden", true);
        });
    
    $("#load-more").on("click", showMoreThemes);

    //Beta section: save form info to localStorage and show it on return visits
    const betaKey = "greenflareBeta";

    function showSavedBeta(info){
        $("#welcome-message").text("Welcome back, " + info.charName);
        $("#saved-details").text(info.platform + " | " + info.device + " | " + info.mode + " | Signed Up " + info.date);
        $("#beta-saved").prop("hidden", false);
    }

    const savedBeta = localStorage.getItem(betaKey);

    if (savedBeta){
        showSavedBeta(JSON.parse(savedBeta));
    }

    //save info on submit
    $("#beta-form").on("submit", function (event){
        event.preventDefault();

        const info = {
            charName: $("#charName").val().trim(),
            platform: $("#platform").val(),
            device: $("#device").val(),
            mode: $("#mode").val(),
            date: new Date().toLocaleDateString()
        };

        if (info.charName === "") {
            return;
        }

        localStorage.setItem(betaKey, JSON.stringify(info));
        showSavedBeta(info);
        this.reset();
    });
    
    //clears saved data on button click
    $("#clear-beta").on("click", function () {
        localStorage.removeItem(betaKey);
        $("#beta-saved").prop("hidden", true);
        $("#charName").trigger("focus");
    });

    //turns FAQs question list into jQuery UI accordion
    $("#faq-list").accordion({
        heightStyle: "content",
        collapsible: true,
        icons: false
    });
});