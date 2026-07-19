package com.voting.exception;

public class DuplicateElectionException extends RuntimeException {

    public DuplicateElectionException(String message) {
        super(message);
    }
}
