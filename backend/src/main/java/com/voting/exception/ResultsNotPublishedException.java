package com.voting.exception;

public class ResultsNotPublishedException extends RuntimeException {

    public ResultsNotPublishedException(String message) {
        super(message);
    }
}
